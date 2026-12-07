/**
 * Exact gas for the X Layer mainnet deploy and a full on-chain run of one circle, measured by executing the same
 * transactions on the local fork of X Layer mainnet (real TapeOut processor bytecode, real USDT0), then reverting.
 * Prices: eth_gasPrice and the processor's fee getters are read live from X Layer mainnet.
 *
 * usage: ALAJO_RPC_URL=http://127.0.0.1:8546 bun scripts/estimate-mainnet.ts
 */
import { createPublicClient, encodeAbiParameters, encodeDeployData, encodeFunctionData, formatEther, http, keccak256, parseAbi, type Address, type Hex } from "viem";
import { readFileSync, writeFileSync } from "node:fs";
import { alajoCirclesAbi, erc20Abi } from "@alajo/chain/abi";

const FORK = process.env.ALAJO_RPC_URL || "http://127.0.0.1:8546";
const MAINNET = "https://rpc.xlayer.tech";
const CPU = (process.env.ALAJO_CPU || "0xAa13ae45b0B2D52f210Ad7Ef12997113a0ebAF21") as Address;
const USDT0 = "0x779Ded0c9e1022225f8E0630b35a9b54bE713736" as Address;
const fork = createPublicClient({ transport: http(FORK), pollingInterval: 150 });
const main = createPublicClient({ transport: http(MAINNET) });
let rid = 1;
async function rpc(method: string, params: unknown[] = []) {
  const r = await fetch(FORK, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: rid++, method, params }) });
  const j = await r.json();
  if (j.error) throw new Error(`${method}: ${JSON.stringify(j.error)}`);
  return j.result;
}
const cpuAbi = parseAbi([
  "function transistors() view returns (address)",
  "function TAPEOUT_FEE() view returns (uint256)",
  "function tapeout(bytes nl, uint32 nIn, uint32 nOut) payable returns (uint256)",
  "function nextId() view returns (uint256)",
]);
const trAbi = parseAbi(["function mint(uint256 id, uint256 amount) payable", "function mintPrice() view returns (uint256)", "function protocolFee() view returns (uint256)"]);

type Line = { step: string; gas: bigint; value: bigint };
const lines: Line[] = [];
async function send(step: string, from: Address, to: Address | null, data: Hex, value = 0n) {
  const tx: Record<string, string> = { from, data, value: "0x" + value.toString(16) };
  if (to) tx.to = to;
  const hash = (await rpc("eth_sendTransaction", [tx])) as Hex;
  const r = await fork.waitForTransactionReceipt({ hash });
  if (r.status !== "success") throw new Error("reverted: " + step);
  lines.push({ step, gas: r.gasUsed, value });
  return r;
}
const addr = (n: number) => ("0xa1a1" + n.toString(16).padStart(36, "0")) as Address;

async function run() {
  const snap = await rpc("evm_snapshot");
  try {
    const deployer = addr(0xe01);
    const members = [addr(0xe11), addr(0xe12), addr(0xe13)];
    for (const a of [deployer, ...members]) {
      await rpc("anvil_impersonateAccount", [a]);
      await rpc("anvil_setBalance", [a, "0x" + (10n ** 18n).toString(16)]);
    }
    // ---- deploy: mint components, tape out, deploy the contract
    const sheet = JSON.parse(readFileSync(new URL("../../../packages/chain/src/data/alajo.netlist.json", import.meta.url), "utf8"));
    const tr = (await fork.readContract({ address: CPU, abi: cpuAbi, functionName: "transistors" })) as Address;
    const [mintPrice, protocolFee, tapeFee] = await Promise.all([
      main.readContract({ address: tr, abi: trAbi, functionName: "mintPrice" }),
      main.readContract({ address: tr, abi: trAbi, functionName: "protocolFee" }),
      main.readContract({ address: CPU, abi: cpuAbi, functionName: "TAPEOUT_FEE" }),
    ]);
    await send("Mint 465 NAND", deployer, tr, encodeFunctionData({ abi: trAbi, functionName: "mint", args: [0n, BigInt(sheet.nand)] }), BigInt(sheet.nand) * mintPrice + protocolFee);
    await send("Mint 24 LATCH", deployer, tr, encodeFunctionData({ abi: trAbi, functionName: "mint", args: [1n, BigInt(sheet.latch)] }), BigInt(sheet.latch) * mintPrice + protocolFee);
    const chipId = (await fork.readContract({ address: CPU, abi: cpuAbi, functionName: "nextId" })) as bigint;
    await send("Tape out the Alajo chip", deployer, CPU, encodeFunctionData({ abi: cpuAbi, functionName: "tapeout", args: [sheet.hex, 8, 15] }), tapeFee);
    const art = JSON.parse(readFileSync(new URL("../../../contracts/out/AlajoCircles.sol/AlajoCircles.json", import.meta.url), "utf8"));
    const dep = await send("Deploy AlajoCircles", deployer, null, encodeDeployData({ abi: alajoCirclesAbi, bytecode: art.bytecode.object, args: [CPU, chipId, deployer, 50] }));
    const C = dep.contractAddress as Address;
    const deployLines = lines.length;

    // ---- one full circle: 3 seats, 1 USDT0 a round, bond 1 USDT0, 120 s rounds, one miss in round 2
    for (const m of members) {
      const slot = keccak256(encodeAbiParameters([{ type: "address" }, { type: "uint256" }], [m, 51n]));
      await rpc("anvil_setStorageAt", [USDT0, slot, "0x" + (10_000_000n).toString(16).padStart(64, "0")]);
      await send("Approve USDT0", m, USDT0, encodeFunctionData({ abi: erc20Abi, functionName: "approve", args: [C, 10n ** 30n] }));
    }
    const call = (step: string, from: Address, fn: string, args: unknown[]) => send(step, from, C, (encodeFunctionData as (p: unknown) => Hex)({ abi: alajoCirclesAbi, functionName: fn, args }));
    await call("Create circle (seat 1, bond)", members[0], "createCircle", [USDT0, 1_000_000n, 1_000_000n, 120n, 3, "Mainnet circle"]);
    await call("Join (seat 2)", members[1], "join", [1n]);
    await call("Join (seat 3, starts round 1)", members[2], "join", [1n]);
    await call("Pay round 1, seat 2", members[1], "contribute", [1n]);
    await call("Pay round 1, seat 3", members[2], "contribute", [1n]);
    await call("Pay round 1, seat 1 (closes, pays seat 1)", members[0], "contribute", [1n]);
    await call("Pay round 2, seat 1", members[0], "contribute", [1n]);
    await call("Pay round 2, seat 2", members[1], "contribute", [1n]);
    await rpc("evm_increaseTime", [121]); await rpc("evm_mine", []);
    await call("Close round 2 (seat 3 slashed, pays seat 2)", members[0], "closeRound", [1n]);
    await call("Pay round 3, seat 1", members[0], "contribute", [1n]);
    await call("Pay round 3, seat 2", members[1], "contribute", [1n]);
    await call("Pay round 3, seat 3 (closes, pays seat 3)", members[2], "contribute", [1n]);
    await call("Withdraw bond, seat 1", members[0], "withdrawBond", [1n, 0]);
    await call("Withdraw bond, seat 2", members[1], "withdrawBond", [1n, 1]);

    const gasPrice = await main.getGasPrice();
    const fmt = (l: Line[]) => {
      const gas = l.reduce((a, x) => a + x.gas, 0n);
      const value = l.reduce((a, x) => a + x.value, 0n);
      return { gas, value, okb: gas * gasPrice + value };
    };
    const d = fmt(lines.slice(0, deployLines));
    const f = fmt(lines.slice(deployLines));
    const out = {
      measuredAt: new Date().toISOString(),
      processor: CPU,
      gasPriceWei: gasPrice.toString(),
      fees: { mintPrice: mintPrice.toString(), protocolFee: protocolFee.toString(), tapeoutFee: tapeFee.toString() },
      steps: lines.map((l) => ({ step: l.step, gas: Number(l.gas), valueOkb: formatEther(l.value), costOkb: formatEther(l.gas * gasPrice + l.value) })),
      deploy: { gas: Number(d.gas), feesOkb: formatEther(d.value), totalOkb: formatEther(d.okb) },
      circleRun: { gas: Number(f.gas), totalOkb: formatEther(f.okb) },
      total: { okb: formatEther(d.okb + f.okb), withTenfoldGasHeadroomOkb: formatEther((d.gas + f.gas) * gasPrice * 10n + d.value) },
    };
    writeFileSync(new URL("../../../contracts/ops/mainnet-estimate.json", import.meta.url), JSON.stringify(out, null, 2) + "\n");
    for (const s of out.steps) console.log(`${s.step.padEnd(46)} ${String(s.gas).padStart(10)} gas  ${s.costOkb} OKB`);
    console.log("deploy", out.deploy, "\ncircle", out.circleRun, "\ntotal", out.total, "\ngas price", gasPrice.toString(), "wei");
  } finally {
    await rpc("evm_revert", [snap]);
  }
}
run().catch((e) => { console.error(e); process.exit(1); });
