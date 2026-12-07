// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @notice Test stand-in for a TapeOut processor: stores TAP-02 netlists (NAND and LATCH records) and runs
///         `step` with the exact beat semantics of TAP-02 section 4. Used so unit tests execute the real Alajo
///         netlist bytes without a fork. The fork suite checks this evaluator against the live processor.
contract NetlistCPU {
    struct C {
        bytes nl;
        uint32 nIn;
        uint32 nOut;
        uint32 nState;
        uint32 gates;
    }

    mapping(uint256 => C) internal cs;
    uint256 public nextId = 1;

    function tapeout(bytes calldata nl, uint32 nIn, uint32 nOut) external payable returns (uint256 id) {
        uint32 latches;
        uint32 gates;
        for (uint256 p = 0; p < nl.length;) {
            uint8 op = uint8(nl[p]);
            if (op == 0) { p += 7; gates++; }
            else if (op == 1) { p += 4; latches++; gates++; }
            else revert("bad opcode");
        }
        id = nextId++;
        cs[id] = C(nl, nIn, nOut, latches, gates);
    }

    function circuitInfo(uint256 id) external view returns (uint32, uint32, uint32, uint32) {
        C storage c = cs[id];
        require(c.nl.length > 0, "no circuit");
        return (c.nIn, c.nOut, c.nState, c.gates);
    }

    function step(uint256 id, bytes calldata state, bytes calldata inputs) external view returns (bytes memory newState, bytes memory outputs) {
        C storage c = cs[id];
        bytes memory nl = c.nl;
        uint256 nIn = c.nIn;
        // count elements
        uint256 n;
        for (uint256 p = 0; p < nl.length;) { p += uint8(nl[p]) == 0 ? 7 : 4; n++; }
        uint8[] memory w = new uint8[](2 + nIn + n);
        w[1] = 1;
        for (uint256 i = 0; i < nIn; i++) w[2 + i] = _bit(inputs, i);
        uint256[] memory latchD = new uint256[](c.nState);
        uint256 sb;
        uint256 k = 2 + nIn;
        for (uint256 p = 0; p < nl.length; k++) {
            if (uint8(nl[p]) == 0) {
                uint256 a = _u24(nl, p + 1);
                uint256 b = _u24(nl, p + 4);
                w[k] = (w[a] & w[b]) ^ 1;
                p += 7;
            } else {
                latchD[sb] = _u24(nl, p + 1);
                w[k] = _bit(state, sb);
                sb++;
                p += 4;
            }
        }
        newState = new bytes((c.nState + 7) / 8);
        for (uint256 i = 0; i < c.nState; i++) if (w[latchD[i]] == 1) newState[i >> 3] |= bytes1(uint8(1 << (i & 7)));
        outputs = new bytes((uint256(c.nOut) + 7) / 8);
        uint256 base = w.length - c.nOut;
        for (uint256 i = 0; i < c.nOut; i++) if (w[base + i] == 1) outputs[i >> 3] |= bytes1(uint8(1 << (i & 7)));
    }

    function _bit(bytes calldata d, uint256 i) internal pure returns (uint8) {
        return (i >> 3) < d.length ? uint8(d[i >> 3]) >> (i & 7) & 1 : 0;
    }

    function _u24(bytes memory d, uint256 p) internal pure returns (uint256) {
        return (uint256(uint8(d[p])) << 16) | (uint256(uint8(d[p + 1])) << 8) | uint256(uint8(d[p + 2]));
    }
}
