// Writes the netlist and its datasheet for the contracts, tests and web app.
import { writeFileSync, mkdirSync } from "node:fs";
import { build, netlistHex, stats, checkWellFormed, N_IN, N_OUT, N_STATE } from "./alajo.mjs";
const els = build();
checkWellFormed(els);
const hex = netlistHex(els);
const s = stats(els);
const sheet = { name: "Alajo", nIn: N_IN, nOut: N_OUT, nState: N_STATE, nand: s.nand, latch: s.latch, bytes: (hex.length - 2) / 2, hex };
mkdirSync("../test/fixtures", { recursive: true });
writeFileSync("alajo.netlist.json", JSON.stringify(sheet, null, 2) + "\n");
writeFileSync("../test/fixtures/alajo.netlist.json", JSON.stringify(sheet, null, 2) + "\n");
writeFileSync("../../packages/chain/src/data/alajo.netlist.json", JSON.stringify(sheet, null, 2) + "\n");
console.log(`Alajo: ${s.nand} NAND + ${s.latch} LATCH, ${sheet.bytes} bytes`);
