// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC1967Proxy} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";
import {AlajoCircles} from "../../src/AlajoCircles.sol";
import {ITapeOutCircuits} from "../../src/ITapeOut.sol";

/// Deploys AlajoCircles the way mainnet does: implementation, then an ERC1967 proxy that runs initialize.
library DeployCircles {
    function deploy(ITapeOutCircuits cpu, uint256 chipId, address treasury, uint16 feeBps, address owner)
        internal
        returns (AlajoCircles)
    {
        AlajoCircles impl = new AlajoCircles();
        return proxy(impl, cpu, chipId, treasury, feeBps, owner);
    }

    function proxy(AlajoCircles impl, ITapeOutCircuits cpu, uint256 chipId, address treasury, uint16 feeBps, address owner)
        internal
        returns (AlajoCircles)
    {
        bytes memory init = abi.encodeCall(AlajoCircles.initialize, (cpu, chipId, treasury, feeBps, owner));
        return AlajoCircles(address(new ERC1967Proxy(address(impl), init)));
    }
}
