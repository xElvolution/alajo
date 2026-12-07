// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ITapeOutCircuits} from "./ITapeOut.sol";
import {Initializable} from "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import {UUPSUpgradeable} from "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import {ERC1967Utils} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Utils.sol";
import {Ownable2StepUpgradeable} from "@openzeppelin/contracts-upgradeable/access/Ownable2StepUpgradeable.sol";

interface IERC20 {
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function balanceOf(address who) external view returns (uint256);
}

/// @title AlajoCircles
/// @notice Rotating savings circles (ajo, esusu) whose rules run in a TapeOut sequential circuit.
/// @dev This contract holds money and keeps time. It never decides who is paid, who missed or who moves
///      back in line: every one of those decisions is the output of `step` on the Alajo chip, and the
///      chip's LATCH state is stored here verbatim and fed back on the next beat.
///
///      Chip interface (see circuit/alajo.mjs):
///        state  3 bytes  received bitmap, deferred bitmap, paid bitmap (seat i = bit i)
///        input  1 byte   op (0 contribute, 1 close, 2 read) | seat << 2 | (size - 1) << 5
///        output 2 bytes  accepted, payout, recipient(3), slash(8), done, allPaid
///
///      Backed seats: a member can name a backer, and the backer can then take the seat for the member
///      by posting the bond from their own wallet (`joinFor`). The chip is unchanged and still decides
///      every slash; the slash simply comes out of the backer's bond, and whatever is left at the end goes
///      back to the backer. Anyone can pay a round for a member (`contributeFor`).
///
///      Upgrades: the contract sits behind an ERC1967 proxy (UUPS). The chip circuit itself is immutable on
///      TapeOut. The owner can only change this contract through a public 48 hour timelock: `proposeUpgrade`
///      announces the new implementation on chain, and `upgradeToAndCall` is refused until the delay has passed.
///      Storage is append only: new state goes after `upgradeReadyAt`, out of `__gap`.
contract AlajoCircles is Initializable, UUPSUpgradeable, Ownable2StepUpgradeable {
    uint8 internal constant OP_CONTRIBUTE = 0;
    uint8 internal constant OP_CLOSE = 1;
    uint8 internal constant OP_READ = 2;
    uint8 public constant MAX_SEATS = 8;
    uint16 public constant MAX_FEE_BPS = 100;
    uint64 public constant UPGRADE_DELAY = 48 hours;

    enum Phase {
        Open, // filling seats
        Running, // rounds in progress
        Finished // every seat collected, bonds can be withdrawn
    }

    struct Circle {
        address token;
        address creator;
        uint128 contribution; // per seat per round, token units
        uint128 bond; // locked per seat at join, covers missed rounds
        uint64 period; // seconds per round
        uint64 roundDue; // close is allowed from this time (or as soon as every seat has paid)
        uint128 pot; // collected for the current round
        uint8 size;
        uint8 joined;
        uint8 round; // rounds closed so far
        Phase phase;
        bytes3 state; // the chip's LATCH state, exactly as `step` returned it
        string name;
    }

    struct Seat {
        address member;
        address backer; // who posted the bond, or zero when the member posted it
        uint128 bondLeft;
        uint128 received; // total pot collected
        uint8 missed;
        bool bondWithdrawn;
    }

    ITapeOutCircuits public cpu;
    uint256 public chipId;
    address public treasury;
    uint16 public feeBps;

    uint256 public circleCount;
    mapping(uint256 => Circle) internal circles;
    mapping(uint256 => mapping(uint8 => Seat)) internal seats;
    mapping(uint256 => mapping(address => uint8)) public seatPlusOne;
    /// @notice The backer a member has agreed to, per circle, until the seat is taken.
    mapping(uint256 => mapping(address => address)) public backerNamed;

    uint256 private locked;

    /// @notice The implementation the owner has announced, and the time from which it can be applied.
    address public pendingImplementation;
    uint64 public upgradeReadyAt;

    uint256[44] private __gap;

    event CircleCreated(uint256 indexed id, address indexed creator, address token, uint128 contribution, uint128 bond, uint64 period, uint8 size, string name);
    event Joined(uint256 indexed id, address indexed member, uint8 seat);
    event Started(uint256 indexed id, uint64 roundDue);
    event Contributed(uint256 indexed id, address indexed member, uint8 seat, uint8 round, uint128 amount, bytes3 state);
    event Slashed(uint256 indexed id, address indexed member, uint8 seat, uint8 round, uint128 amount);
    event PaidOut(uint256 indexed id, address indexed member, uint8 seat, uint8 round, uint128 amount, uint128 fee);
    event RoundClosed(uint256 indexed id, uint8 round, bytes3 state, uint16 outputs, uint64 nextDue);
    event Finished(uint256 indexed id);
    event BondWithdrawn(uint256 indexed id, address indexed member, uint8 seat, uint128 amount);
    event BackerNamed(uint256 indexed id, address indexed member, address indexed backer);
    event Backed(uint256 indexed id, address indexed backer, address indexed member, uint8 seat, uint128 bond);
    event PaidFor(uint256 indexed id, address indexed payer, address indexed member, uint8 seat, uint8 round);
    event BondReturned(uint256 indexed id, address indexed to, uint8 seat, uint128 amount);
    event TreasuryChanged(address indexed previous, address indexed next);
    event FeeChanged(uint16 previous, uint16 next);
    event UpgradeProposed(address indexed implementation, uint64 readyAt);
    event UpgradeCancelled(address indexed implementation);

    error BadChip();
    error BadParams();
    error NotOpen();
    error AlreadyJoined();
    error NotRunning();
    error NotMember();
    error Rejected();
    error TooEarly();
    error NotFinished();
    error NothingToWithdraw();
    error TransferFailed();
    error Reentrancy();
    error NotNamed();
    error NotBondOwner();
    error UpgradeNotProposed();
    error UpgradeNotReady();

    modifier nonReentrant() {
        if (locked == 2) revert Reentrancy();
        locked = 2;
        _;
        locked = 1;
    }

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    /// @notice Runs once, through the proxy. `owner_` takes ownership here, so the deploying key never holds it.
    function initialize(ITapeOutCircuits cpu_, uint256 chipId_, address treasury_, uint16 feeBps_, address owner_)
        external
        initializer
    {
        (uint32 nIn, uint32 nOut, uint32 nState,) = cpu_.circuitInfo(chipId_);
        if (nIn != 8 || nOut != 15 || nState != 24) revert BadChip();
        if (feeBps_ > MAX_FEE_BPS || (feeBps_ > 0 && treasury_ == address(0))) revert BadParams();
        __Ownable_init(owner_);
        __Ownable2Step_init();
        __UUPSUpgradeable_init();
        cpu = cpu_;
        chipId = chipId_;
        treasury = treasury_;
        feeBps = feeBps_;
        locked = 1;
    }

    // ---------------------------------------------------------------- owner

    /// @notice Where the circle fee goes. Cannot be zero while a fee is charged.
    function setTreasury(address treasury_) external onlyOwner {
        if (treasury_ == address(0) && feeBps > 0) revert BadParams();
        emit TreasuryChanged(treasury, treasury_);
        treasury = treasury_;
    }

    /// @notice The circle fee, capped at MAX_FEE_BPS (1%).
    function setFeeBps(uint16 feeBps_) external onlyOwner {
        if (feeBps_ > MAX_FEE_BPS || (feeBps_ > 0 && treasury == address(0))) revert BadParams();
        emit FeeChanged(feeBps, feeBps_);
        feeBps = feeBps_;
    }

    /// @notice Announces a new implementation. It can be applied with `upgradeToAndCall` after UPGRADE_DELAY.
    function proposeUpgrade(address newImplementation) external onlyOwner {
        if (newImplementation.code.length == 0) revert BadParams();
        uint64 readyAt = uint64(block.timestamp) + UPGRADE_DELAY;
        pendingImplementation = newImplementation;
        upgradeReadyAt = readyAt;
        emit UpgradeProposed(newImplementation, readyAt);
    }

    /// @notice Drops the announced implementation.
    function cancelUpgrade() external onlyOwner {
        address pending = pendingImplementation;
        if (pending == address(0)) revert UpgradeNotProposed();
        delete pendingImplementation;
        delete upgradeReadyAt;
        emit UpgradeCancelled(pending);
    }

    /// @notice The live implementation behind the proxy.
    function implementation() external view returns (address) {
        return ERC1967Utils.getImplementation();
    }

    function version() external pure virtual returns (string memory) {
        return "1.0.0";
    }

    function _authorizeUpgrade(address newImplementation) internal override onlyOwner {
        if (newImplementation != pendingImplementation || upgradeReadyAt == 0) revert UpgradeNotProposed();
        if (block.timestamp < upgradeReadyAt) revert UpgradeNotReady();
        delete pendingImplementation;
        delete upgradeReadyAt;
    }

    // ---------------------------------------------------------------- actions

    /// @notice Creates a circle and takes seat 0. Payout order is seat order, locked as seats fill.
    function createCircle(address token, uint128 contribution, uint128 bond, uint64 period, uint8 size, string calldata name)
        external
        nonReentrant
        returns (uint256 id)
    {
        if (token == address(0) || contribution == 0 || size < 2 || size > MAX_SEATS || period < 60 || bytes(name).length > 48) {
            revert BadParams();
        }
        id = ++circleCount;
        Circle storage c = circles[id];
        c.token = token;
        c.creator = msg.sender;
        c.contribution = contribution;
        c.bond = bond;
        c.period = period;
        c.size = size;
        c.name = name;
        emit CircleCreated(id, msg.sender, token, contribution, bond, period, size, name);
        _join(id, c, msg.sender, address(0));
    }

    /// @notice Locks the bond and takes the next seat. The circle starts when the last seat fills.
    function join(uint256 id) external nonReentrant {
        Circle storage c = circles[id];
        if (c.phase != Phase.Open || c.size == 0) revert NotOpen();
        _join(id, c, msg.sender, address(0));
    }

    /// @notice A member agrees to be backed by `backer` in an open circle. No money moves. Naming
    ///         zero clears it. The member can still join and post their own bond instead.
    function nameBacker(uint256 id, address backer) external {
        Circle storage c = circles[id];
        if (c.phase != Phase.Open || c.size == 0) revert NotOpen();
        if (backer == msg.sender) revert BadParams();
        if (seatPlusOne[id][msg.sender] != 0) revert AlreadyJoined();
        backerNamed[id][msg.sender] = backer;
        emit BackerNamed(id, msg.sender, backer);
    }

    /// @notice The named backer takes the next seat for `member` and posts the bond from their own
    ///         wallet. Slashes come out of that bond, and what is left goes back to the backer.
    function joinFor(uint256 id, address member) external nonReentrant {
        Circle storage c = circles[id];
        if (c.phase != Phase.Open || c.size == 0) revert NotOpen();
        if (member == address(0) || member == msg.sender) revert BadParams();
        if (backerNamed[id][member] != msg.sender) revert NotNamed();
        _join(id, c, member, msg.sender);
        emit Backed(id, msg.sender, member, c.joined - 1, c.bond);
    }

    /// @notice Pays this round's share. The chip decides whether it is accepted. When every seat has
    ///         paid, the round closes in the same transaction and the pot goes out.
    function contribute(uint256 id) external nonReentrant {
        _contribute(id, msg.sender);
    }

    /// @notice Pays this round's share for `member` from the caller's wallet. The chip treats it
    ///         exactly like the member paying.
    function contributeFor(uint256 id, address member) external nonReentrant {
        _contribute(id, member);
    }

    /// @notice Closes the round once it is due. Anyone can call it. Seats that did not pay are slashed
    ///         and moved back by the chip, and the pot goes to the seat the chip names.
    function closeRound(uint256 id) external nonReentrant {
        Circle storage c = circles[id];
        if (c.phase != Phase.Running) revert NotRunning();
        if (block.timestamp < c.roundDue) revert TooEarly();
        _close(id, c);
    }

    /// @notice After the last payout, whatever is left of a seat's bond goes back to whoever posted it:
    ///         the backer for a backed seat, otherwise the member. The member or the backer can call it.
    function withdrawBond(uint256 id, uint8 seat) external nonReentrant {
        Circle storage c = circles[id];
        if (c.phase != Phase.Finished) revert NotFinished();
        if (seat >= c.size) revert NotMember();
        Seat storage st = seats[id][seat];
        address bondOwner = st.backer == address(0) ? st.member : st.backer;
        if (msg.sender != bondOwner && msg.sender != st.member) revert NotBondOwner();
        if (st.bondWithdrawn || st.bondLeft == 0) revert NothingToWithdraw();
        st.bondWithdrawn = true;
        uint128 amount = st.bondLeft;
        st.bondLeft = 0;
        _push(c.token, bondOwner, amount);
        emit BondWithdrawn(id, st.member, seat, amount);
        if (bondOwner != st.member) emit BondReturned(id, bondOwner, seat, amount);
    }

    // ---------------------------------------------------------------- views

    function getCircle(uint256 id) external view returns (Circle memory) {
        return circles[id];
    }

    function getSeat(uint256 id, uint8 seat) external view returns (Seat memory) {
        return seats[id][seat];
    }

    function getSeats(uint256 id) external view returns (Seat[] memory out) {
        uint8 n = circles[id].size;
        out = new Seat[](n);
        for (uint8 i = 0; i < n; i++) out[i] = seats[id][i];
    }

    /// @notice What the chip says right now, without changing anything (op = read).
    function chipRead(uint256 id) external view returns (bytes3 state, uint16 outputs) {
        Circle storage c = circles[id];
        (, outputs) = _step(c, OP_READ, 0);
        state = c.state;
    }

    // ---------------------------------------------------------------- internals

    /// @dev `backer` posts the bond; zero means the member does. A backed seat records the backer.
    function _join(uint256 id, Circle storage c, address member, address backer) internal {
        if (seatPlusOne[id][member] != 0) revert AlreadyJoined();
        uint8 seat = c.joined;
        c.joined = seat + 1;
        seatPlusOne[id][member] = seat + 1;
        delete backerNamed[id][member];
        seats[id][seat] = Seat({member: member, backer: backer, bondLeft: c.bond, received: 0, missed: 0, bondWithdrawn: false});
        if (c.bond > 0) _pull(c.token, backer == address(0) ? member : backer, c.bond);
        emit Joined(id, member, seat);
        if (c.joined == c.size) {
            c.phase = Phase.Running;
            c.roundDue = uint64(block.timestamp) + c.period;
            emit Started(id, c.roundDue);
        }
    }

    function _contribute(uint256 id, address member) internal {
        Circle storage c = circles[id];
        if (c.phase != Phase.Running) revert NotRunning();
        uint8 s = seatPlusOne[id][member];
        if (s == 0) revert NotMember();
        uint8 seat = s - 1;

        (bytes3 next, uint16 out) = _step(c, OP_CONTRIBUTE, seat);
        if (out & 1 == 0) revert Rejected();
        c.state = next;
        c.pot += c.contribution;
        _pull(c.token, msg.sender, c.contribution);
        emit Contributed(id, member, seat, c.round, c.contribution, next);
        if (msg.sender != member) emit PaidFor(id, msg.sender, member, seat, c.round);

        if ((out >> 14) & 1 == 1) _close(id, c);
    }

    function _close(uint256 id, Circle storage c) internal {
        (bytes3 next, uint16 out) = _step(c, OP_CLOSE, 0);
        uint8 round = c.round;
        uint128 pot = c.pot;

        uint8 slash = uint8(out >> 5);
        for (uint8 i = 0; i < c.size; i++) {
            if ((slash >> i) & 1 == 1) {
                Seat storage st = seats[id][i];
                uint128 take = st.bondLeft < c.contribution ? st.bondLeft : c.contribution;
                st.bondLeft -= take;
                st.missed += 1;
                pot += take;
                emit Slashed(id, st.member, i, round, take);
            }
        }

        c.state = next;
        c.pot = 0;
        c.round = round + 1;

        if ((out >> 1) & 1 == 1) {
            uint8 r = uint8((out >> 2) & 7);
            Seat storage rs = seats[id][r];
            uint128 fee = uint128((uint256(pot) * feeBps) / 10_000);
            uint128 net = pot - fee;
            rs.received += net;
            if (fee > 0) _push(c.token, treasury, fee);
            if (net > 0) _push(c.token, rs.member, net);
            emit PaidOut(id, rs.member, r, round, net, fee);
        }

        uint64 nextDue = 0;
        if ((out >> 13) & 1 == 1) {
            c.phase = Phase.Finished;
            c.roundDue = 0;
            emit Finished(id);
        } else {
            nextDue = uint64(block.timestamp) + c.period;
            c.roundDue = nextDue;
        }
        emit RoundClosed(id, round, next, out, nextDue);
    }

    function _step(Circle storage c, uint8 op, uint8 seat) internal view returns (bytes3 next, uint16 out) {
        (bytes memory ns, bytes memory o) = cpu.step(chipId, abi.encodePacked(c.state), abi.encodePacked(_input(op, seat, c.size)));
        if (ns.length < 3 || o.length < 2) revert BadChip();
        next = bytes3(ns);
        out = uint16(uint8(o[0])) | (uint16(uint8(o[1])) << 8);
    }

    function _input(uint8 op, uint8 seat, uint8 size) internal pure returns (bytes1) {
        return bytes1(op | (seat << 2) | ((size - 1) << 5));
    }

    function _pull(address token, address from, uint256 amount) internal {
        (bool ok, bytes memory data) = token.call(abi.encodeCall(IERC20.transferFrom, (from, address(this), amount)));
        if (!ok || (data.length != 0 && !abi.decode(data, (bool)))) revert TransferFailed();
    }

    function _push(address token, address to, uint256 amount) internal {
        (bool ok, bytes memory data) = token.call(abi.encodeCall(IERC20.transfer, (to, amount)));
        if (!ok || (data.length != 0 && !abi.decode(data, (bool)))) revert TransferFailed();
    }
}
