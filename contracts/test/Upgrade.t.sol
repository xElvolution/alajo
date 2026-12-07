// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {stdJson} from "forge-std/StdJson.sol";
import {OwnableUpgradeable} from "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";
import {Initializable} from "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import {AlajoCircles} from "../src/AlajoCircles.sol";
import {ITapeOutCircuits} from "../src/ITapeOut.sol";
import {NetlistCPU} from "./utils/NetlistCPU.sol";
import {TestUSD} from "./utils/TestUSD.sol";
import {DeployCircles} from "./utils/DeployCircles.sol";

/// A next version used to prove that an upgrade keeps every circle, seat and setting.
contract AlajoCirclesV2 is AlajoCircles {
    function version() external pure override returns (string memory) {
        return "2.0.0";
    }
}

/// Proxy, ownership and the 48 hour upgrade timelock.
contract UpgradeTest is Test {
    using stdJson for string;

    NetlistCPU cpu;
    uint256 chip;
    AlajoCircles circles;
    TestUSD usd;
    address treasury = address(0x7EA5);
    address owner = address(0x0A11);
    address stranger = address(0xBAD);
    address[] m;

    function setUp() public {
        string memory sheet = vm.readFile(string.concat(vm.projectRoot(), "/test/fixtures/alajo.netlist.json"));
        cpu = new NetlistCPU();
        chip = cpu.tapeout(sheet.readBytes(".hex"), 8, 15);
        circles = DeployCircles.deploy(ITapeOutCircuits(address(cpu)), chip, treasury, 50, owner);
        usd = new TestUSD();
        for (uint256 i = 0; i < 3; i++) {
            address a = address(uint160(0xA000 + i));
            m.push(a);
            usd.mint(a, 1_000e6);
            vm.prank(a);
            usd.approve(address(circles), type(uint256).max);
        }
    }

    function test_initializeSetsEverything() public view {
        assertEq(circles.owner(), owner);
        assertEq(circles.treasury(), treasury);
        assertEq(circles.feeBps(), 50);
        assertEq(circles.chipId(), chip);
        assertEq(address(circles.cpu()), address(cpu));
        assertEq(circles.version(), "1.0.0");
        assertTrue(circles.implementation() != address(0));
    }

    function test_deployerNeverOwns() public view {
        assertTrue(circles.owner() != address(this));
    }

    function test_initializeOnlyOnce() public {
        vm.expectRevert(Initializable.InvalidInitialization.selector);
        circles.initialize(ITapeOutCircuits(address(cpu)), chip, stranger, 0, stranger);
    }

    function test_implementationCannotBeInitialized() public {
        AlajoCircles impl = AlajoCircles(circles.implementation());
        vm.expectRevert(Initializable.InvalidInitialization.selector);
        impl.initialize(ITapeOutCircuits(address(cpu)), chip, stranger, 0, stranger);
    }

    function test_ownerSetsTreasuryAndFee() public {
        vm.startPrank(owner);
        circles.setTreasury(address(0xFEE));
        circles.setFeeBps(100);
        vm.expectRevert(AlajoCircles.BadParams.selector);
        circles.setFeeBps(101);
        vm.expectRevert(AlajoCircles.BadParams.selector);
        circles.setTreasury(address(0));
        vm.stopPrank();
        assertEq(circles.treasury(), address(0xFEE));
        assertEq(circles.feeBps(), 100);
    }

    function test_nonOwnerReverts() public {
        address impl = address(new AlajoCirclesV2());
        bytes memory err = abi.encodeWithSelector(OwnableUpgradeable.OwnableUnauthorizedAccount.selector, stranger);
        vm.startPrank(stranger);
        vm.expectRevert(err);
        circles.setTreasury(stranger);
        vm.expectRevert(err);
        circles.setFeeBps(0);
        vm.expectRevert(err);
        circles.proposeUpgrade(impl);
        vm.expectRevert(err);
        circles.cancelUpgrade();
        vm.expectRevert(err);
        circles.upgradeToAndCall(impl, "");
        vm.stopPrank();
    }

    function test_upgradeNeedsProposal() public {
        address impl = address(new AlajoCirclesV2());
        vm.prank(owner);
        vm.expectRevert(AlajoCircles.UpgradeNotProposed.selector);
        circles.upgradeToAndCall(impl, "");
    }

    function test_timelockEnforced() public {
        address impl = address(new AlajoCirclesV2());
        vm.prank(owner);
        circles.proposeUpgrade(impl);
        assertEq(circles.pendingImplementation(), impl);
        assertEq(circles.upgradeReadyAt(), block.timestamp + 48 hours);

        vm.warp(block.timestamp + 48 hours - 1);
        vm.prank(owner);
        vm.expectRevert(AlajoCircles.UpgradeNotReady.selector);
        circles.upgradeToAndCall(impl, "");

        // a different implementation than the one announced is refused even after the delay
        address other = address(new AlajoCirclesV2());
        vm.warp(block.timestamp + 1);
        vm.prank(owner);
        vm.expectRevert(AlajoCircles.UpgradeNotProposed.selector);
        circles.upgradeToAndCall(other, "");
    }

    function test_cancelUpgrade() public {
        address impl = address(new AlajoCirclesV2());
        vm.startPrank(owner);
        vm.expectRevert(AlajoCircles.UpgradeNotProposed.selector);
        circles.cancelUpgrade();
        circles.proposeUpgrade(impl);
        circles.cancelUpgrade();
        vm.warp(block.timestamp + 49 hours);
        vm.expectRevert(AlajoCircles.UpgradeNotProposed.selector);
        circles.upgradeToAndCall(impl, "");
        vm.stopPrank();
        assertEq(circles.pendingImplementation(), address(0));
    }

    function test_upgradePreservesState() public {
        vm.prank(m[0]);
        uint256 id = circles.createCircle(address(usd), 10e6, 10e6, 1 days, 3, "Kept circle");
        vm.prank(m[1]);
        circles.join(id);
        vm.prank(m[2]);
        circles.join(id);
        vm.prank(m[0]);
        circles.contribute(id);
        AlajoCircles.Circle memory before = circles.getCircle(id);
        uint256 held = usd.balanceOf(address(circles));

        address impl = address(new AlajoCirclesV2());
        vm.prank(owner);
        circles.proposeUpgrade(impl);
        vm.warp(block.timestamp + 48 hours);
        vm.prank(owner);
        circles.upgradeToAndCall(impl, "");

        assertEq(circles.implementation(), impl);
        assertEq(circles.version(), "2.0.0");
        assertEq(circles.pendingImplementation(), address(0));
        assertEq(circles.owner(), owner);
        assertEq(circles.treasury(), treasury);
        assertEq(circles.chipId(), chip);
        assertEq(circles.circleCount(), 1);
        AlajoCircles.Circle memory after_ = circles.getCircle(id);
        assertEq(after_.state, before.state);
        assertEq(after_.pot, before.pot);
        assertEq(uint8(after_.phase), uint8(before.phase));
        assertEq(circles.getSeat(id, 2).member, m[2]);
        assertEq(usd.balanceOf(address(circles)), held);

        // circles keep running on the new implementation, with the guard still armed
        vm.prank(m[1]);
        circles.contribute(id);
        vm.prank(m[2]);
        circles.contribute(id);
        assertEq(circles.getCircle(id).round, 1);
    }

    function test_ownershipIsTwoStep() public {
        vm.prank(owner);
        circles.transferOwnership(stranger);
        assertEq(circles.owner(), owner);
        vm.prank(stranger);
        circles.acceptOwnership();
        assertEq(circles.owner(), stranger);
    }
}
