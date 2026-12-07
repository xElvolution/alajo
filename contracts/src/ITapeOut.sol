// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// TapeOut processor factory on X Layer: 0x1f09DAeFA827f02CBb40967cc91b259763760761
interface ITapeOutFactory {
    function isCPU(address cpu) external view returns (bool);
    function cpuCount() external view returns (uint256);
    function cpuAt(uint256 i) external view returns (address circuits);
    function deployFee() external view returns (uint256);
    function bem() external view returns (address);
    function createCPU(string calldata name, string calldata symbol, string calldata story, uint256 transistorSupply, uint256 mintPrice)
        external
        payable
        returns (address transistors, address circuits);
}

/// Circuits contract (ERC-721) of one processor. `step` runs one beat of a sequential circuit (TAP-02).
interface ITapeOutCircuits {
    function circuitInfo(uint256 id) external view returns (uint32 nIn, uint32 nOut, uint32 nState, uint32 gateCount);
    function step(uint256 id, bytes calldata state, bytes calldata inputs) external view returns (bytes memory newState, bytes memory outputs);
    function eval(uint256 id, bytes calldata inputs) external view returns (bytes memory outputs);
    function tapeout(bytes calldata nl, uint32 nIn, uint32 nOut) external payable returns (uint256 id);
    function TAPEOUT_FEE() external view returns (uint256);
    function transistors() external view returns (address);
    function ownerOf(uint256 tokenId) external view returns (address);
}

interface ITapeOutTransistors {
    function mint(uint256 id, uint256 amount) external payable;
    function mintPrice() external view returns (uint256);
    function protocolFee() external view returns (uint256);
}
