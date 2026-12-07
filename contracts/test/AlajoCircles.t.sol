// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {stdJson} from "forge-std/StdJson.sol";
import {AlajoCircles} from "../src/AlajoCircles.sol";
import {ITapeOutCircuits} from "../src/ITapeOut.sol";
import {NetlistCPU} from "./utils/NetlistCPU.sol";
import {TestUSD} from "./utils/TestUSD.sol";
import {AlajoSpec} from "./utils/AlajoSpec.sol";
import {DeployCircles} from "./utils/DeployCircles.sol";

/// Unit and fuzz tests. Every decision runs through the real Alajo netlist on a TAP-02 evaluator.
contract AlajoCirclesTest is Test {
    using stdJson for string;

    NetlistCPU cpu;
    uint256 chip;
    AlajoCircles circles;
    TestUSD usd;
    address treasury = address(0x7EA5);
    address[] m;
    uint128 constant SHARE = 10e6;
    uint64 constant WEEK = 7 days;

    function setUp() public {
        string memory sheet = vm.readFile(string.concat(vm.projectRoot(), "/test/fixtures/alajo.netlist.json"));
        cpu = new NetlistCPU();
        chip = cpu.tapeout(sheet.readBytes(".hex"), 8, 15);
        circles = DeployCircles.deploy(ITapeOutCircuits(address(cpu)), chip, treasury, 50, treasury);
        usd = new TestUSD();
        for (uint256 i = 0; i < 8; i++) {
            address a = address(uint160(0xA000 + i));
            m.push(a);
            usd.mint(a, 1_000e6);
            vm.prank(a);
            usd.approve(address(circles), type(uint256).max);
        }
    }

    // ------------------------------------------------------------ helpers

    function _circle(uint8 size, uint128 bond) internal returns (uint256 id) {
        vm.prank(m[0]);
        id = circles.createCircle(address(usd), SHARE, bond, WEEK, size, "Test circle");
        for (uint8 i = 1; i < size; i++) {
            vm.prank(m[i]);
            circles.join(id);
        }
    }

    function _pay(uint256 id, uint8 seat) internal {
        vm.prank(m[seat]);
        circles.contribute(id);
    }

    function _held() internal view returns (uint256) {
        return usd.balanceOf(address(circles));
    }

    // ------------------------------------------------------------ chip and setup

    function test_netlistIsTheAlajoChip() public view {
        (uint32 nIn, uint32 nOut, uint32 nState, uint32 gates) = cpu.circuitInfo(chip);
        assertEq(nIn, 8);
        assertEq(nOut, 15);
        assertEq(nState, 24);
        assertEq(gates, 489);
    }

    function test_rejectsWrongChip() public {
        uint256 other = cpu.tapeout(hex"0000000200000200000003000003", 1, 1);
        AlajoCircles impl = new AlajoCircles();
        vm.expectRevert(AlajoCircles.BadChip.selector);
        DeployCircles.proxy(impl, ITapeOutCircuits(address(cpu)), other, treasury, 50, treasury);
    }

    function test_rejectsBadFee() public {
        AlajoCircles impl = new AlajoCircles();
        vm.expectRevert(AlajoCircles.BadParams.selector);
        DeployCircles.proxy(impl, ITapeOutCircuits(address(cpu)), chip, treasury, 101, treasury);
        vm.expectRevert(AlajoCircles.BadParams.selector);
        DeployCircles.proxy(impl, ITapeOutCircuits(address(cpu)), chip, address(0), 50, treasury);
    }

    function test_createValidates() public {
        vm.startPrank(m[0]);
        vm.expectRevert(AlajoCircles.BadParams.selector);
        circles.createCircle(address(usd), SHARE, SHARE, WEEK, 1, "x");
        vm.expectRevert(AlajoCircles.BadParams.selector);
        circles.createCircle(address(usd), SHARE, SHARE, WEEK, 9, "x");
        vm.expectRevert(AlajoCircles.BadParams.selector);
        circles.createCircle(address(usd), 0, SHARE, WEEK, 4, "x");
        vm.expectRevert(AlajoCircles.BadParams.selector);
        circles.createCircle(address(usd), SHARE, SHARE, 10, 4, "x");
        vm.expectRevert(AlajoCircles.BadParams.selector);
        circles.createCircle(address(0), SHARE, SHARE, WEEK, 4, "x");
        vm.stopPrank();
    }

    function test_joinLocksBondAndStartsWhenFull() public {
        vm.prank(m[0]);
        uint256 id = circles.createCircle(address(usd), SHARE, SHARE, WEEK, 3, "Three");
        assertEq(_held(), SHARE);
        vm.prank(m[0]);
        vm.expectRevert(AlajoCircles.AlreadyJoined.selector);
        circles.join(id);
        vm.prank(m[1]);
        circles.join(id);
        assertEq(uint8(circles.getCircle(id).phase), uint8(AlajoCircles.Phase.Open));
        vm.prank(m[1]);
        vm.expectRevert(AlajoCircles.NotRunning.selector);
        circles.contribute(id);
        vm.prank(m[2]);
        circles.join(id);
        AlajoCircles.Circle memory c = circles.getCircle(id);
        assertEq(uint8(c.phase), uint8(AlajoCircles.Phase.Running));
        assertEq(c.roundDue, block.timestamp + WEEK);
        assertEq(_held(), 3 * SHARE);
        vm.prank(m[3]);
        vm.expectRevert(AlajoCircles.NotOpen.selector);
        circles.join(id);
    }

    // ------------------------------------------------------------ rounds

    function test_doublePayIsRejectedByTheChip() public {
        uint256 id = _circle(4, SHARE);
        _pay(id, 1);
        vm.prank(m[1]);
        vm.expectRevert(AlajoCircles.Rejected.selector);
        circles.contribute(id);
        vm.prank(m[7]);
        vm.expectRevert(AlajoCircles.NotMember.selector);
        circles.contribute(id);
    }

    function test_lastPaymentClosesAndPaysSeatOne() public {
        uint256 id = _circle(4, SHARE);
        uint256 before = usd.balanceOf(m[0]);
        for (uint8 i = 1; i < 4; i++) _pay(id, i);
        assertEq(circles.getCircle(id).pot, 3 * SHARE);
        _pay(id, 0); // seat 1 pays last and collects in the same tx
        uint256 pot = 4 * SHARE;
        uint256 fee = pot * 50 / 10_000;
        assertEq(usd.balanceOf(m[0]), before - SHARE + pot - fee);
        assertEq(usd.balanceOf(treasury), fee);
        AlajoCircles.Circle memory c = circles.getCircle(id);
        assertEq(c.round, 1);
        assertEq(c.pot, 0);
        assertEq(uint8(c.state[0]), 1, "received bit for seat 1");
        assertEq(uint8(c.state[2]), 0, "paid bits cleared");
    }

    function test_closeTooEarly() public {
        uint256 id = _circle(3, SHARE);
        vm.expectRevert(AlajoCircles.TooEarly.selector);
        circles.closeRound(id);
    }

    function test_missSlashesBondAndMovesToBack() public {
        uint256 id = _circle(4, SHARE);
        // round 1: seat 1 (index 0) misses; the chip must skip it and pay seat 2
        for (uint8 i = 1; i < 4; i++) _pay(id, i);
        vm.warp(block.timestamp + WEEK);
        uint256 before = usd.balanceOf(m[1]);
        circles.closeRound(id);
        AlajoCircles.Seat memory s0 = circles.getSeat(id, 0);
        assertEq(s0.bondLeft, 0);
        assertEq(s0.missed, 1);
        uint256 pot = 4 * SHARE; // 3 payments plus the slashed bond
        assertEq(usd.balanceOf(m[1]) - before, pot - pot * 50 / 10_000);
        // order from here: seats 3, 4, then the deferred seat 1
        uint8[3] memory want = [2, 3, 0];
        for (uint256 r = 0; r < 3; r++) {
            uint256 b = usd.balanceOf(m[want[r]]);
            for (uint8 i = 0; i < 4; i++) _pay(id, i);
            assertGt(usd.balanceOf(m[want[r]]) + SHARE, b + SHARE * 3, "recipient got the pot");
            assertEq(circles.getSeat(id, want[r]).received > 0, true);
        }
        assertEq(uint8(circles.getCircle(id).phase), uint8(AlajoCircles.Phase.Finished));
    }

    function test_exhaustedBondLeavesPotShort() public {
        uint256 id = _circle(3, SHARE);
        // seat 3 misses rounds 1 and 2: first miss is covered, second is not
        _pay(id, 0); _pay(id, 1);
        vm.warp(block.timestamp + WEEK);
        circles.closeRound(id);
        _pay(id, 0); _pay(id, 1);
        vm.warp(block.timestamp + WEEK);
        uint256 b = usd.balanceOf(m[1]);
        vm.recordLogs();
        circles.closeRound(id);
        uint256 got = usd.balanceOf(m[1]) - b;
        uint256 pot = 2 * SHARE;
        assertEq(got, pot - pot * 50 / 10_000, "short pot, no bond left");
        assertEq(circles.getSeat(id, 2).missed, 2);
    }

    function test_withdrawBondAfterFinish() public {
        uint256 id = _circle(2, SHARE);
        vm.prank(m[0]);
        vm.expectRevert(AlajoCircles.NotFinished.selector);
        circles.withdrawBond(id, 0);
        for (uint8 r = 0; r < 2; r++) { _pay(id, 0); _pay(id, 1); }
        assertEq(uint8(circles.getCircle(id).phase), uint8(AlajoCircles.Phase.Finished));
        uint256 b = usd.balanceOf(m[1]);
        vm.prank(m[0]);
        vm.expectRevert(AlajoCircles.NotBondOwner.selector);
        circles.withdrawBond(id, 1);
        vm.prank(m[1]);
        circles.withdrawBond(id, 1);
        assertEq(usd.balanceOf(m[1]) - b, SHARE);
        vm.prank(m[1]);
        vm.expectRevert(AlajoCircles.NothingToWithdraw.selector);
        circles.withdrawBond(id, 1);
        vm.prank(m[0]);
        circles.withdrawBond(id, 0);
        assertEq(_held(), 0, "contract holds nothing after everyone withdraws");
    }

    function test_chipReadDoesNotChangeState() public {
        uint256 id = _circle(3, SHARE);
        _pay(id, 1);
        (bytes3 st, uint16 out) = circles.chipRead(id);
        assertEq(st, circles.getCircle(id).state);
        assertEq(out & 1, 0);
    }

    // ------------------------------------------------------------ fuzz

    /// The netlist evaluator equals the plain Solidity spec on random (state, input) pairs.
    function testFuzz_netlistMatchesSpec(uint24 state, uint8 input) public view {
        (bytes memory ns, bytes memory o) = cpu.step(chip, abi.encodePacked(_le(state)), abi.encodePacked(bytes1(input)));
        (uint24 wantS, uint16 wantO) = AlajoSpec.step(state, input);
        uint24 gotS = uint24(uint8(ns[0])) | (uint24(uint8(ns[1])) << 8) | (uint24(uint8(ns[2])) << 16);
        uint16 gotO = uint16(uint8(o[0])) | (uint16(uint8(o[1])) << 8);
        assertEq(gotS, wantS, "state");
        assertEq(gotO, wantO, "outputs");
    }

    function _le(uint24 s) internal pure returns (bytes3) {
        return bytes3(bytes.concat(bytes1(uint8(s)), bytes1(uint8(s >> 8)), bytes1(uint8(s >> 16))));
    }

    /// Random pay or miss patterns over a whole circle: every seat collects exactly once, clean seats
    /// always collect before seats that missed, and money is conserved.
    function testFuzz_wholeCircle(uint8 sizeSeed, uint256 missSeed) public {
        uint8 n = uint8(bound(sizeSeed, 2, 8));
        uint256 id = _circle(n, SHARE * 2);
        uint256 supply;
        for (uint256 i = 0; i < 8; i++) supply += usd.balanceOf(m[i]);
        supply += _held() + usd.balanceOf(treasury);

        uint8 deferredMask;
        uint8 collectedMask;
        for (uint8 r = 0; r < n; r++) {
            uint8 missing = uint8(uint256(keccak256(abi.encode(missSeed, r))) & ((1 << n) - 1));
            if (missing == (1 << n) - 1) missing &= ~uint8(1); // at least one payer keeps rounds moving
            bool anyMiss = missing != 0;
            for (uint8 s = 0; s < n; s++) if ((missing >> s) & 1 == 0) _pay(id, s);
            if (anyMiss) { vm.warp(block.timestamp + WEEK); circles.closeRound(id); }
            deferredMask |= missing;
            // who collected this round?
            uint8 now_ = uint8(circles.getCircle(id).state[0]);
            uint8 fresh = now_ & ~collectedMask;
            assertEq(_pop(fresh), 1, "exactly one seat collects per round");
            // clean seats first: if the collector is deferred, no clean seat may be waiting
            if (fresh & deferredMask != 0) {
                uint8 cleanWaiting = uint8((1 << n) - 1) & ~now_ & ~deferredMask;
                assertEq(cleanWaiting, 0, "a clean seat was skipped");
            }
            collectedMask = now_;
        }
        assertEq(collectedMask, uint8((1 << n) - 1), "every seat collected");
        assertEq(uint8(circles.getCircle(id).phase), uint8(AlajoCircles.Phase.Finished));
        uint256 after_;
        for (uint256 i = 0; i < 8; i++) after_ += usd.balanceOf(m[i]);
        after_ += _held() + usd.balanceOf(treasury);
        assertEq(after_, supply, "no money created or lost");
        uint256 bonds;
        for (uint8 s = 0; s < n; s++) bonds += circles.getSeat(id, s).bondLeft;
        assertEq(_held(), bonds, "contract holds exactly the unspent bonds");
    }

    function _pop(uint8 x) internal pure returns (uint8 k) {
        while (x != 0) { k += x & 1; x >>= 1; }
    }
}
