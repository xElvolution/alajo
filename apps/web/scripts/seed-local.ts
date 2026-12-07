/**
 * Seeds the local X Layer fork with circles that exercise every screen. Every step is a real transaction
 * against the real TapeOut processor on the fork; nothing is written to state directly except test balances.
 *
 * Bonds are N minus 1 shares, the default the app proposes, so every seat that pays every round collects a whole pot.
 *
 *  1  "Friday circle"    5 seats, 10 USDT0 weekly, bond 40. Seat 3 is backed: its member named a backer, and the
 *                          backer posted the bond. Round 1 paid in full, seat 3 missed round 2 (slashed from the
 *                          backer's bond, moved back). Round 3: every other seat has paid, the user (seat 4) has
 *                          not. The user's payment is the last one, so it closes the round and pays the user.
 *  2  "Market traders"   6 seats, 25 USDT0 weekly, bond 125. Three seats taken, open to join. Member 0x…b05 has
 *                          named the user as backer, so the user can post that bond from /circle/2/back.
 *  3  "Office circle"    4 seats, 20 USDT0 every 2 weeks, bond 60. The user missed round 1 and was moved back.
 *
 * usage: ALAJO_RPC_URL=http://127.0.0.1:8546 bun scripts/seed-local.ts
 */
import { createPublicClient, encodeAbiParameters, encodeFunctionData, http, keccak256, type Address, type Hex } from "viem";
import { writeFileSync } from "node:fs";
import { alajoCirclesAbi, erc20Abi } from "@alajo/chain/abi";
import local from "@alajo/chain/data/local.json";

const RPC = process.env.ALAJO_RPC_URL || "http://127.0.0.1:8546";
const USDT0 = "0x779Ded0c9e1022225f8E0630b35a9b54bE713736" as Address;
const C = local.circles as Address;
const pc = createPublicClient({ transport: http(RPC), pollingInterval: 150 });
let rid = 1;
async function rpc(method: string, params: unknown[] = []) {
  const r = await fetch(RPC, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: rid++, method, params }) });
  const j = await r.json();
  if (j.error) throw new Error(`${method}: ${JSON.stringify(j.error)}`);
  return j.result;
}
const addr = (n: number) => ("0xa1a1" + n.toString(16).padStart(36, "0")) as Address;
const USER = addr(0xb04);
const MEMBERS = [addr(0xb01), addr(0xb02), addr(0xb03), USER, addr(0xb05), addr(0xb06), addr(0xb07), addr(0xb08), addr(0xb09)];
const BACKER = addr(0xbb1);
const U = (n: number) => BigInt(Math.round(n * 1e6));

async function send(from: Address, to: Address, data: Hex) {
  const hash = (await rpc("eth_sendTransaction", [{ from, to, data }])) as Hex;
  const r = await pc.waitForTransactionReceipt({ hash });
  if (r.status !== "success") throw new Error("reverted " + hash);
  return r;
}
const call = (from: Address, fn: string, args: unknown[]) => send(from, C, encodeFunctionData({ abi: alajoCirclesAbi, functionName: fn as never, args: args as never }));

async function main() {
  for (const m of [...MEMBERS, BACKER]) {
    await rpc("anvil_impersonateAccount", [m]);
    await rpc("anvil_setBalance", [m, "0x" + (10n ** 18n).toString(16)]);
    const slot = keccak256(encodeAbiParameters([{ type: "address" }, { type: "uint256" }], [m, 51n]));
    await rpc("anvil_setStorageAt", [USDT0, slot, "0x" + U(500).toString(16).padStart(64, "0")]);
    await send(m, USDT0, encodeFunctionData({ abi: erc20Abi, functionName: "approve", args: [C, 2n ** 255n] }));
  }
  const WEEK = 7 * 86400;
  const warp = async (s: number) => { await rpc("evm_increaseTime", [s]); await rpc("evm_mine", []); };
  const count = async () => Number(await pc.readContract({ address: C, abi: alajoCirclesAbi, functionName: "circleCount" }));

  // Create all three first so ids are stable: 1 Friday, 2 Market traders, 3 Office.
  await call(MEMBERS[0], "createCircle", [USDT0, U(10), U(40), BigInt(WEEK), 5, "Friday circle"]);
  const one = BigInt(await count());
  await call(MEMBERS[5], "createCircle", [USDT0, U(25), U(125), BigInt(WEEK), 6, "Market traders"]);
  const two = BigInt(await count());
  await call(MEMBERS[8], "createCircle", [USDT0, U(20), U(60), BigInt(2 * WEEK), 4, "Office circle"]);
  const three = BigInt(await count());

  // 3: Office circle, the user (seat 2) misses round 1. Runs first because it moves chain time two weeks.
  for (const m of [USER, MEMBERS[0], MEMBERS[1]]) await call(m, "join", [three]);
  for (const m of [MEMBERS[8], MEMBERS[0], MEMBERS[1]]) await call(m, "contribute", [three]);
  await warp(2 * WEEK + 60);
  await call(MEMBERS[0], "closeRound", [three]); // user slashed and moved back, seat 1 collects

  // 1: Friday circle
  await call(MEMBERS[1], "join", [one]);
  await call(MEMBERS[2], "nameBacker", [one, BACKER]); // seat 3 agrees to be backed
  await call(BACKER, "joinFor", [one, MEMBERS[2]]); // the backer posts the bond, the member holds the seat
  for (const m of [USER, MEMBERS[4]]) await call(m, "join", [one]);
  for (const m of [MEMBERS[0], MEMBERS[1], MEMBERS[2], USER, MEMBERS[4]]) await call(m, "contribute", [one]); // round 1 closes, seat 1 collects
  for (const m of [MEMBERS[0], MEMBERS[1], USER, MEMBERS[4]]) await call(m, "contribute", [one]); // seat 3 misses round 2
  await warp(WEEK + 60);
  await call(MEMBERS[4], "closeRound", [one]); // seat 3 slashed from the backer's bond and moved back, seat 2 collects
  for (const m of [MEMBERS[0], MEMBERS[1], MEMBERS[2], MEMBERS[4]]) await call(m, "contribute", [one]); // round 3, user still to pay

  // 2: Market traders stays open with three seats taken
  for (const m of [MEMBERS[6], MEMBERS[7]]) await call(m, "join", [two]);
  await call(MEMBERS[4], "nameBacker", [two, USER]); // asks the user to back their seat: open /circle/2/back?member=<seat holder>

  writeFileSync(new URL("../../../packages/chain/src/data/local-seed.json", import.meta.url), JSON.stringify({ user: USER, backer: BACKER, members: MEMBERS.filter((m) => m !== USER), circles: { friday: Number(one), open: Number(two), missed: Number(three) }, note: "Written by scripts/seed-local.ts" }, null, 2) + "\n");
  console.log("seeded circles", one, two, three, "user", USER);
}
main().catch((e) => { console.error(e); process.exit(1); });
