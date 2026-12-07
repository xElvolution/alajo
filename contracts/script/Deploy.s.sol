// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Script, console2} from "forge-std/Script.sol";
import {stdJson} from "forge-std/StdJson.sol";
import {ERC1967Proxy} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";
import {AlajoCircles} from "../src/AlajoCircles.sol";
import {ITapeOutCircuits, ITapeOutTransistors} from "../src/ITapeOut.sol";

/// Mints the components, tapes out the Alajo chip on a TapeOut processor and deploys AlajoCircles as a UUPS
/// implementation behind an ERC1967 proxy. initialize hands ownership to ALAJO_OWNER (default ALAJO_TREASURY) in the
/// same transaction, so the deploying key never owns the contract. The app talks to the proxy.
/// env: ALAJO_CPU (processor Circuits address), ALAJO_TREASURY, ALAJO_OWNER, ALAJO_FEE_BPS, ALAJO_DEPLOY_NAME,
///      optional ALAJO_CHIP_ID (reuse a chip already taped out), optional ALAJO_DEPLOYER_KEY (read here, never logged;
///      without it the broadcast uses --sender/--unlocked, as on the local fork).
contract Deploy is Script {
    using stdJson for string;

    function run() external {
        string memory sheet = vm.readFile(string.concat(vm.projectRoot(), "/test/fixtures/alajo.netlist.json"));
        bytes memory netlist = sheet.readBytes(".hex");
        uint256 nand = sheet.readUint(".nand");
        uint256 latch = sheet.readUint(".latch");
        ITapeOutCircuits cpu = ITapeOutCircuits(vm.envAddress("ALAJO_CPU"));
        address treasury = vm.envAddress("ALAJO_TREASURY");
        uint16 feeBps = uint16(vm.envUint("ALAJO_FEE_BPS"));
        address owner = vm.envOr("ALAJO_OWNER", treasury);

        uint256 key = vm.envOr("ALAJO_DEPLOYER_KEY", uint256(0));
        if (key != 0) {
            address deployer = vm.addr(key);
            console2.log("deployer", deployer);
            console2.log("deployer balance (wei)", deployer.balance);
            vm.startBroadcast(key);
        } else {
            vm.startBroadcast();
        }
        uint256 chipId = vm.envOr("ALAJO_CHIP_ID", uint256(0));
        if (chipId == 0) {
            ITapeOutTransistors t = ITapeOutTransistors(cpu.transistors());
            t.mint{value: nand * t.mintPrice() + t.protocolFee()}(0, nand);
            t.mint{value: latch * t.mintPrice() + t.protocolFee()}(1, latch);
            chipId = cpu.tapeout{value: cpu.TAPEOUT_FEE()}(netlist, 8, 15);
        }
        AlajoCircles impl = new AlajoCircles();
        bytes memory init = abi.encodeCall(AlajoCircles.initialize, (cpu, chipId, treasury, feeBps, owner));
        AlajoCircles circles = AlajoCircles(address(new ERC1967Proxy(address(impl), init)));
        vm.stopBroadcast();
        require(circles.owner() == owner && circles.treasury() == treasury && circles.chipId() == chipId, "init");
        require(circles.implementation() == address(impl), "impl");

        console2.log("chipId", chipId);
        console2.log("circles (proxy)", address(circles));
        console2.log("implementation", address(impl));
        console2.log("owner", owner);
        string memory o = "deploy";
        o.serialize("chainId", block.chainid);
        o.serialize("cpu", address(cpu));
        o.serialize("chipId", chipId);
        o.serialize("treasury", treasury);
        o.serialize("owner", owner);
        o.serialize("implementation", address(impl));
        o.serialize("proxy", address(circles));
        o.serialize("feeBps", uint256(feeBps));
        o.serialize("block", block.number);
        string memory out = o.serialize("circles", address(circles));
        vm.writeJson(out, string.concat(vm.projectRoot(), "/deployments/", vm.envString("ALAJO_DEPLOY_NAME"), ".json"));
    }
}
