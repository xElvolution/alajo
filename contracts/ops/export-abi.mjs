// Regenerates the AlajoCircles ABI in packages/chain/src/abi.ts from the Foundry build output.
// Usage (repo root): (cd contracts && forge build) && node contracts/ops/export-abi.mjs
import { readFileSync, writeFileSync } from "node:fs";
const root = new URL("../../", import.meta.url);
const art = JSON.parse(readFileSync(new URL("contracts/out/AlajoCircles.sol/AlajoCircles.json", root), "utf8"));
const file = new URL("packages/chain/src/abi.ts", root);
const src = readFileSync(file, "utf8");
const tail = src.slice(src.indexOf("export const erc20Abi"));
const head = "// Generated from contracts/out/AlajoCircles.sol/AlajoCircles.json. Do not edit by hand.\n";
writeFileSync(file, head + "export const alajoCirclesAbi = " + JSON.stringify(art.abi, null, 2) + " as const;\n\n" + tail);
console.log("abi.ts: " + art.abi.length + " entries");
