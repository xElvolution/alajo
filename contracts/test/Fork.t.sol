// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test, console2} from "forge-std/Test.sol";
import {stdJson} from "forge-std/StdJson.sol";
import {AlajoCircles} from "../src/AlajoCircles.sol";
import {ITapeOutCircuits, ITapeOutTransistors, ITapeOutFactory} from "../src/ITapeOut.sol";
import {NetlistCPU} from "./utils/NetlistCPU.sol";
import {DeployCircles} from "./utils/DeployCircles.sol";

interface IERC20x {
    function balanceOf(address) external view returns (uint256);
    function approve(address, uint256) external returns (bool);
}

/// Runs against a fork of X Layer mainnet: the real TapeOut factory, a real processor and real USDT0.
///   XLAYER_RPC=https://rpc.xlayer.tech forge test --match-path test/Fork.t.sol --fork-url $XLAYER_RPC -vv
contract ForkTest is Test {
    using stdJson for string;

    ITapeOutFactory constant FACTORY = ITapeOutFactory(0x1f09DAeFA827f02CBb40967cc91b259763760761);
    ITapeOutCircuits constant CPU = ITapeOutCircuits(0xAa13ae45b0B2D52f210Ad7Ef12997113a0ebAF21);
    address constant USDT0 = 0x779Ded0c9e1022225f8E0630b35a9b54bE713736;
    address deployer = address(0xa1a1000000000000000000000000000000000D01);

    bytes netlist;
    uint256 chip;

    function setUp() public {
        if (block.chainid != 196) return;
        string memory sheet = vm.readFile(string.concat(vm.projectRoot(), "/test/fixtures/alajo.netlist.json"));
        netlist = sheet.readBytes(".hex");
        vm.deal(deployer, 10 ether);
        vm.startPrank(deployer);
        ITapeOutTransistors t = ITapeOutTransistors(CPU.transistors());
        t.mint{value: 465 * t.mintPrice() + t.protocolFee()}(0, 465);
        t.mint{value: 24 * t.mintPrice() + t.protocolFee()}(1, 24);
        chip = CPU.tapeout{value: CPU.TAPEOUT_FEE()}(netlist, 8, 15);
        vm.stopPrank();
    }

    function test_realProcessorRunsTheChip() public {
        if (block.chainid != 196) { console2.log("skipped: not an X Layer fork"); return; }
        assertTrue(FACTORY.isCPU(address(CPU)), "registered processor");
        (uint32 nIn, uint32 nOut, uint32 nState, uint32 gates) = CPU.circuitInfo(chip);
        assertEq(nIn, 8); assertEq(nOut, 15); assertEq(nState, 24); assertEq(gates, 489);
        assertEq(CPU.ownerOf(chip), deployer);

        // the live processor and the test evaluator agree on 96 random beats
        NetlistCPU local = new NetlistCPU();
        uint256 lid = local.tapeout(netlist, 8, 15);
        for (uint256 i = 0; i < 96; i++) {
            uint256 r = uint256(keccak256(abi.encode(i)));
            bytes memory st = abi.encodePacked(bytes3(uint24(r)));
            bytes memory inp = abi.encodePacked(bytes1(uint8(r >> 24)));
            (bytes memory a, bytes memory ao) = CPU.step(chip, st, inp);
            (bytes memory b, bytes memory bo) = local.step(lid, st, inp);
            assertEq(keccak256(a), keccak256(b), "state");
            assertEq(keccak256(ao), keccak256(bo), "outputs");
        }
    }

    function test_fullCircleWithUsdt0() public {
        if (block.chainid != 196) { console2.log("skipped: not an X Layer fork"); return; }
        AlajoCircles circles = DeployCircles.deploy(CPU, chip, address(0x7EA5), 50, address(0x0A11));
        address[5] memory m;
        for (uint256 i = 0; i < 5; i++) {
            m[i] = address(uint160(uint256(0x00a1a1000000000000000000000000000000000b01) + i));
            deal(USDT0, m[i], 100e6);
            vm.prank(m[i]);
            IERC20x(USDT0).approve(address(circles), type(uint256).max);
        }
        vm.prank(m[0]);
        uint256 id = circles.createCircle(USDT0, 10e6, 10e6, 7 days, 5, "Fork circle");
        for (uint256 i = 1; i < 5; i++) { vm.prank(m[i]); circles.join(id); }

        uint256 g = gasleft();
        vm.prank(m[1]); circles.contribute(id);
        console2.log("gas: contribute, one chip step", g - gasleft());
        for (uint256 i = 2; i < 5; i++) { vm.prank(m[i]); circles.contribute(id); }
        uint256 before = IERC20x(USDT0).balanceOf(m[0]);
        g = gasleft();
        vm.prank(m[0]); circles.contribute(id);
        console2.log("gas: last contribute, step + close step + payout", g - gasleft());
        assertEq(IERC20x(USDT0).balanceOf(m[0]) + 10e6 - before, 49.75e6, "seat 1 pays 10 and receives the 49.75 pot in one tx");

        // round 2: seat 3 misses, closed after the deadline; the chip pays seat 2 and moves seat 3 back
        for (uint256 i = 0; i < 5; i++) if (i != 2) { vm.prank(m[i]); circles.contribute(id); }
        vm.warp(block.timestamp + 7 days);
        g = gasleft();
        circles.closeRound(id);
        console2.log("gas: closeRound with one miss", g - gasleft());
        assertEq(circles.getSeat(id, 2).missed, 1);
        assertGt(circles.getSeat(id, 1).received, 0);
        // rounds 3 to 5 in full: order must be seat 4, seat 5, then seat 3
        uint8[3] memory want = [3, 4, 2];
        for (uint256 r = 0; r < 3; r++) {
            for (uint256 i = 0; i < 5; i++) { vm.prank(m[i]); circles.contribute(id); }
            assertGt(circles.getSeat(id, want[r]).received, 0, "chip order");
        }
        assertEq(uint8(circles.getCircle(id).phase), uint8(AlajoCircles.Phase.Finished));
        for (uint256 i = 0; i < 5; i++) {
            if (circles.getSeat(id, uint8(i)).bondLeft > 0) { vm.prank(m[i]); circles.withdrawBond(id, uint8(i)); }
        }
        assertEq(IERC20x(USDT0).balanceOf(address(circles)), 0, "nothing left behind");
    }
}
