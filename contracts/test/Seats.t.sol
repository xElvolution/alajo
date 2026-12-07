// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {stdJson} from "forge-std/StdJson.sol";
import {AlajoCircles} from "../src/AlajoCircles.sol";
import {ITapeOutCircuits} from "../src/ITapeOut.sol";
import {NetlistCPU} from "./utils/NetlistCPU.sol";
import {TestUSD} from "./utils/TestUSD.sol";
import {DeployCircles} from "./utils/DeployCircles.sol";

/// Bond sizing (what a member who collects and then stops paying can take) and backed seats.
/// Every decision still runs through the real Alajo netlist.
contract SeatsTest is Test {
    using stdJson for string;

    NetlistCPU cpu;
    uint256 chip;
    AlajoCircles circles;
    TestUSD usd;
    address treasury = address(0x7EA5);
    address[] m;
    address backer = address(0xB0B);
    address stranger = address(0x5757);
    uint128 constant SHARE = 10e6;
    uint64 constant WEEK = 7 days;
    uint256 constant FEE_BPS = 50;

    function setUp() public {
        string memory sheet = vm.readFile(string.concat(vm.projectRoot(), "/test/fixtures/alajo.netlist.json"));
        cpu = new NetlistCPU();
        chip = cpu.tapeout(sheet.readBytes(".hex"), 8, 15);
        circles = DeployCircles.deploy(ITapeOutCircuits(address(cpu)), chip, treasury, uint16(FEE_BPS), treasury);
        usd = new TestUSD();
        for (uint256 i = 0; i < 8; i++) {
            address a = address(uint160(0xA000 + i));
            m.push(a);
            _fund(a);
        }
        _fund(backer);
        _fund(stranger);
    }

    function _fund(address a) internal {
        usd.mint(a, 1_000e6);
        vm.prank(a);
        usd.approve(address(circles), type(uint256).max);
    }

    function _create(uint8 size, uint128 bond) internal returns (uint256 id) {
        vm.prank(m[0]);
        id = circles.createCircle(address(usd), SHARE, bond, WEEK, size, "Seats");
    }

    function _fill(uint256 id, uint8 from, uint8 size) internal {
        for (uint8 i = from; i < size; i++) {
            vm.prank(m[i]);
            circles.join(id);
        }
    }

    function _pay(uint256 id, uint8 seat) internal {
        vm.prank(m[seat]);
        circles.contribute(id);
    }

    function _bal(address[] memory who) internal view returns (int256[] memory b) {
        b = new int256[](who.length);
        for (uint256 i = 0; i < who.length; i++) b[i] = int256(usd.balanceOf(who[i]));
    }

    /// Runs a whole circle where seat `walker` pays every round up to and including the one it collects
    /// in, then never pays again. Everyone else always pays. Bonds are withdrawn at the end.
    /// Returns each seat's net change in token units.
    function _walkAway(uint8 n, uint128 bond, uint8 walker) internal returns (int256[] memory net) {
        address[] memory who = new address[](n);
        for (uint8 i = 0; i < n; i++) who[i] = m[i];
        int256[] memory before = _bal(who);
        uint256 id = _create(n, bond);
        _fill(id, 1, n);
        bool gone;
        for (uint8 r = 0; r < n; r++) {
            for (uint8 s = 0; s < n; s++) if (!(s == walker && gone)) _pay(id, s);
            if (circles.getCircle(id).round == r) { vm.warp(block.timestamp + WEEK); circles.closeRound(id); }
            if (circles.getSeat(id, walker).received > 0) gone = true;
        }
        assertEq(uint8(circles.getCircle(id).phase), uint8(AlajoCircles.Phase.Finished));
        for (uint8 s = 0; s < n; s++) {
            if (circles.getSeat(id, s).bondLeft > 0) { vm.prank(m[s]); circles.withdrawBond(id, s); }
        }
        int256[] memory afterB = _bal(who);
        net = new int256[](n);
        for (uint8 i = 0; i < n; i++) net[i] = afterB[i] - before[i];
    }

    function _pot(uint8 n) internal pure returns (int256) {
        uint256 pot = uint256(n) * SHARE;
        return int256(pot - pot * FEE_BPS / 10_000);
    }

    // ------------------------------------------------------------ bond sizing

    /// The case behind the bond change: eight seats, bond of one share, seat 1 pays round 1,
    /// collects, and stops. Seat 1 walks away 5.96 shares up and the honest seats pay for it.
    function test_walkAway_oneShareBond_firstCollectorNets5_96Shares() public {
        int256[] memory net = _walkAway(8, SHARE, 0);
        assertEq(net[0], int256(5.96e7), "seat 1 nets +5.96 shares");
        int256 worst = type(int256).max;
        for (uint8 s = 1; s < 8; s++) if (net[s] < worst) worst = net[s];
        assertLt(worst, -int256(uint256(SHARE)), "an honest seat loses more than a share");
    }

    /// With the new default, N minus 1 shares, the same walk away gains nothing and every honest
    /// seat ends exactly where the fee alone puts it.
    function test_walkAway_nMinusOneBond_nobodyGains() public {
        int256[] memory net = _walkAway(8, 7 * SHARE, 0);
        int256 feeOnly = _pot(8) - int256(uint256(8 * SHARE));
        assertEq(net[0], feeOnly, "walker ends at minus the fee");
        for (uint8 s = 1; s < 8; s++) assertEq(net[s], feeOnly, "honest seat ends at minus the fee");
    }

    /// Any seat walking away after it collects, any size: with a bond of N minus 1 shares every honest
    /// seat receives a whole pot, and the walker never comes out ahead of an honest seat.
    function testFuzz_walkAway_nMinusOneBond(uint8 sizeSeed, uint8 walkerSeed) public {
        uint8 n = uint8(bound(sizeSeed, 2, 8));
        uint8 walker = uint8(bound(walkerSeed, 0, n - 1));
        int256[] memory net = _walkAway(n, uint128(n - 1) * SHARE, walker);
        int256 feeOnly = _pot(n) - int256(uint256(n) * SHARE);
        for (uint8 s = 0; s < n; s++) {
            if (s == walker) assertLe(net[s], feeOnly, "walker gains nothing");
            else assertEq(net[s], feeOnly, "honest seat is whole");
        }
    }

    /// Random misses by any seats in any rounds, bond N minus 1 shares: a seat that never misses
    /// collects a whole pot.
    function testFuzz_randomMisses_cleanSeatsCollectWholePot(uint8 sizeSeed, uint256 missSeed) public {
        uint8 n = uint8(bound(sizeSeed, 2, 8));
        uint256 id = _create(n, uint128(n - 1) * SHARE);
        _fill(id, 1, n);
        uint8 everMissed;
        for (uint8 r = 0; r < n; r++) {
            uint8 missing = uint8(uint256(keccak256(abi.encode(missSeed, r))) & ((1 << n) - 1));
            // even seeds: about a quarter of the seats miss in a round; at least one seat always pays
            if (missSeed & 1 == 0) missing &= uint8(uint256(keccak256(abi.encode(missSeed, r, "b")))); // odd seeds: about half miss
            if (missing == (1 << n) - 1) missing &= ~uint8(1);
            for (uint8 s = 0; s < n; s++) if ((missing >> s) & 1 == 0) _pay(id, s);
            if (circles.getCircle(id).round == r) { vm.warp(block.timestamp + WEEK); circles.closeRound(id); }
            everMissed |= missing;
        }
        for (uint8 s = 0; s < n; s++) {
            if ((everMissed >> s) & 1 == 0) assertEq(int256(uint256(circles.getSeat(id, s).received)), _pot(n), "clean seat got a whole pot");
        }
    }

    // ------------------------------------------------------------ backed seats

    function test_backer_mustBeNamedByTheMember() public {
        uint256 id = _create(3, 2 * SHARE);
        vm.prank(backer);
        vm.expectRevert(AlajoCircles.NotNamed.selector);
        circles.joinFor(id, m[1]);
        vm.prank(m[1]);
        circles.nameBacker(id, backer);
        vm.prank(stranger);
        vm.expectRevert(AlajoCircles.NotNamed.selector);
        circles.joinFor(id, m[1]);
        vm.prank(m[1]);
        vm.expectRevert(AlajoCircles.BadParams.selector);
        circles.nameBacker(id, m[1]);
        vm.prank(backer);
        vm.expectRevert(AlajoCircles.BadParams.selector);
        circles.joinFor(id, backer);
        vm.prank(m[0]);
        vm.expectRevert(AlajoCircles.AlreadyJoined.selector);
        circles.nameBacker(id, backer);
    }

    function test_backer_postsTheBondAndTheMemberHoldsTheSeat() public {
        uint256 id = _create(3, 2 * SHARE);
        vm.prank(m[1]);
        circles.nameBacker(id, backer);
        uint256 memberBefore = usd.balanceOf(m[1]);
        uint256 backerBefore = usd.balanceOf(backer);
        vm.expectEmit(true, true, true, true);
        emit AlajoCircles.Backed(id, backer, m[1], 1, 2 * SHARE);
        vm.prank(backer);
        circles.joinFor(id, m[1]);
        assertEq(usd.balanceOf(m[1]), memberBefore, "member paid nothing");
        assertEq(backerBefore - usd.balanceOf(backer), 2 * SHARE, "backer posted the bond");
        AlajoCircles.Seat memory st = circles.getSeat(id, 1);
        assertEq(st.member, m[1]);
        assertEq(st.backer, backer);
        assertEq(circles.seatPlusOne(id, m[1]), 2);
        assertEq(circles.seatPlusOne(id, backer), 0, "the backer holds no seat");
        assertEq(circles.backerNamed(id, m[1]), address(0), "the offer is used up");
        vm.prank(backer);
        vm.expectRevert(AlajoCircles.NotNamed.selector);
        circles.joinFor(id, m[1]);
    }

    function test_backer_memberCanStillJoinAlone() public {
        uint256 id = _create(3, SHARE);
        vm.prank(m[1]);
        circles.nameBacker(id, backer);
        vm.prank(m[1]);
        circles.join(id);
        assertEq(circles.getSeat(id, 1).backer, address(0));
        assertEq(circles.backerNamed(id, m[1]), address(0));
    }

    /// Five seats, seat 3 backed. The member misses round 2: the slash comes out of the backer's bond,
    /// the collector gets a whole pot, and the backer gets the rest of the bond back at the end.
    function test_backer_slashComesFromTheBackersBondAndTheRestReturns() public {
        uint8 n = 5;
        uint128 bond = 4 * SHARE;
        uint256 id = _create(n, bond);
        vm.prank(m[1]); circles.join(id);
        vm.prank(m[2]); circles.nameBacker(id, backer);
        vm.prank(backer); circles.joinFor(id, m[2]);
        _fill(id, 3, n);
        uint256 backerStart = usd.balanceOf(backer);
        uint256 memberStart = usd.balanceOf(m[2]);

        for (uint8 s = 0; s < n; s++) _pay(id, s); // round 1, seat 1 collects
        uint256 b1 = usd.balanceOf(m[1]);
        for (uint8 s = 0; s < n; s++) if (s != 2) _pay(id, s); // round 2, seat 3 misses
        vm.warp(block.timestamp + WEEK);
        circles.closeRound(id);
        assertEq(int256(usd.balanceOf(m[1]) - b1 + SHARE), _pot(n), "seat 2 collected a whole pot");
        AlajoCircles.Seat memory st = circles.getSeat(id, 2);
        assertEq(st.bondLeft, bond - SHARE, "one share cut from the backer's bond");
        assertEq(st.missed, 1);

        // the backer covers the member's next round from their own wallet
        vm.expectEmit(true, true, true, true);
        emit AlajoCircles.PaidFor(id, backer, m[2], 2, 2);
        vm.prank(backer);
        circles.contributeFor(id, m[2]);
        for (uint8 s = 0; s < n; s++) if (s != 2) _pay(id, s);
        for (uint8 r = 3; r < n; r++) for (uint8 s = 0; s < n; s++) _pay(id, s);
        assertEq(uint8(circles.getCircle(id).phase), uint8(AlajoCircles.Phase.Finished));

        vm.prank(stranger);
        vm.expectRevert(AlajoCircles.NotBondOwner.selector);
        circles.withdrawBond(id, 2);
        uint256 backerBeforeWithdraw = usd.balanceOf(backer);
        vm.prank(m[2]); // the member can trigger it, the money still goes to the backer
        circles.withdrawBond(id, 2);
        assertEq(usd.balanceOf(backer) - backerBeforeWithdraw, bond - SHARE, "the rest of the bond went back to the backer");
        // since posting the bond: paid one round for the member, got back the bond minus the one slash
        assertEq(int256(usd.balanceOf(backer)) - int256(backerStart), int256(uint256(bond - SHARE)) - int256(uint256(SHARE)), "backer lost only the slash and the round they chose to pay");
        assertEq(int256(usd.balanceOf(m[2])) - int256(memberStart), _pot(n) - int256(uint256(SHARE) * 3), "member collected once and paid three rounds");
    }

    function test_contributeFor_anyoneCanPayAMembersRound() public {
        uint256 id = _create(2, SHARE);
        _fill(id, 1, 2);
        vm.prank(stranger);
        circles.contributeFor(id, m[1]);
        vm.prank(stranger);
        vm.expectRevert(AlajoCircles.Rejected.selector);
        circles.contributeFor(id, m[1]);
        vm.prank(stranger);
        vm.expectRevert(AlajoCircles.NotMember.selector);
        circles.contributeFor(id, stranger);
    }

    /// Random misses with a backed seat: money is conserved across members, backer, treasury and contract.
    function testFuzz_backedCircleConservesMoney(uint8 sizeSeed, uint8 backedSeed, uint256 missSeed) public {
        uint8 n = uint8(bound(sizeSeed, 2, 8));
        uint8 backed = uint8(bound(backedSeed, 1, n - 1));
        uint256 id = _create(n, uint128(n - 1) * SHARE);
        for (uint8 i = 1; i < n; i++) {
            if (i == backed) { vm.prank(m[i]); circles.nameBacker(id, backer); vm.prank(backer); circles.joinFor(id, m[i]); }
            else { vm.prank(m[i]); circles.join(id); }
        }
        uint256 supply = _supply();
        for (uint8 r = 0; r < n; r++) {
            uint8 missing = uint8(uint256(keccak256(abi.encode(missSeed, r))) & ((1 << n) - 1));
            if (missing == (1 << n) - 1) missing &= ~uint8(1);
            for (uint8 s = 0; s < n; s++) if ((missing >> s) & 1 == 0) _pay(id, s);
            if (circles.getCircle(id).round == r) { vm.warp(block.timestamp + WEEK); circles.closeRound(id); }
        }
        assertEq(_supply(), supply, "no money created or lost");
        uint128 left = circles.getSeat(id, backed).bondLeft;
        uint256 b = usd.balanceOf(backer);
        if (left > 0) { vm.prank(backer); circles.withdrawBond(id, backed); }
        assertEq(usd.balanceOf(backer) - b, left, "backer receives exactly what is left");
    }

    function _supply() internal view returns (uint256 t) {
        for (uint256 i = 0; i < 8; i++) t += usd.balanceOf(m[i]);
        t += usd.balanceOf(backer) + usd.balanceOf(stranger) + usd.balanceOf(treasury) + usd.balanceOf(address(circles));
    }
}
