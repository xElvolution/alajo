// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @notice The Alajo rules written as plain Solidity, independent of the netlist (mirror of circuit/spec.mjs).
library AlajoSpec {
    function step(uint24 state, uint8 input) internal pure returns (uint24 next, uint16 out) {
        uint8 received = uint8(state);
        uint8 deferred = uint8(state >> 8);
        uint8 paid = uint8(state >> 16);
        uint8 op = input & 3;
        uint8 seat = (input >> 2) & 7;
        uint8 size = ((input >> 5) & 7) + 1;
        uint8 active = uint8((uint16(1) << size) - 1);
        uint8 nR = received;
        uint8 nD = deferred;
        uint8 nP = paid;
        if (op == 0) {
            uint8 b = uint8(1 << seat);
            if (b & active != 0 && paid & b == 0) { out |= 1; nP = paid | b; }
        } else if (op == 1) {
            uint8 slash = active & ~paid;
            nD = deferred | slash;
            uint8 waiting = active & ~received;
            uint8 q = waiting & ~nD;
            if (q == 0) q = waiting & nD;
            if (q != 0) {
                uint8 r;
                while ((q >> r) & 1 == 0) r++;
                nR = received | uint8(1 << r);
                out |= 2 | (uint16(r) << 2);
            }
            out |= uint16(slash) << 5;
            nP = 0;
        }
        if (nR & active == active) out |= 1 << 13;
        if (nP & active == active) out |= 1 << 14;
        next = uint24(nR) | (uint24(nD) << 8) | (uint24(nP) << 16);
    }
}
