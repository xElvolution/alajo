import { NextResponse } from "next/server";
import { encodeFunctionData, keccak256, encodeAbiParameters, type Address } from "viem";
import { alajoCirclesAbi, erc20Abi } from "@alajo/chain/abi";
import local from "@alajo/chain/data/local.json";
import seed from "@alajo/chain/data/local-seed.json";
import { LOCAL, upstream } from "@/lib/server/rpc";

export const dynamic = "force-dynamic";

const USDT0 = "0x779Ded0c9e1022225f8E0630b35a9b54bE713736" as Address;
const BALANCE_SLOT = 51n; // USDT0 balances mapping slot on X Layer

async function waitFor(hash: string) {
  for (let i = 0; i < 40; i++) {
    const r = await upstream("eth_getTransactionReceipt", [hash]);
    if (r) { if (r.status !== "0x1") throw new Error("reverted"); return r; }
    await new Promise((s) => setTimeout(s, 250));
  }
  throw new Error("timeout");
}

async function sendAs(from: string, to: string, data: string) {
  await upstream("anvil_impersonateAccount", [from]);
  const hash = await upstream("eth_sendTransaction", [{ from, to, data }]);
  return waitFor(hash);
}

async function fund(addr: Address, usdt: bigint) {
  const slot = keccak256(encodeAbiParameters([{ type: "address" }, { type: "uint256" }], [addr, BALANCE_SLOT]));
  const cur = BigInt(await upstream("eth_call", [{ to: USDT0, data: encodeFunctionData({ abi: erc20Abi, functionName: "balanceOf", args: [addr] }) }, "latest"]));
  await upstream("anvil_setStorageAt", [USDT0, slot, "0x" + (cur + usdt).toString(16).padStart(64, "0")]);
  await upstream("anvil_setBalance", [addr, "0x" + (10n ** 18n).toString(16)]);
}

export async function POST(req: Request) {
  if (!LOCAL) return NextResponse.json({ error: "Not available on this network" }, { status: 404 });
  try {
    const b = await req.json();
    if (b.action === "advance") {
      const secs = Math.min(Math.max(Number(b.seconds) || 0, 1), 60 * 60 * 24 * 60);
      await upstream("evm_increaseTime", [secs]);
      await upstream("evm_mine", []);
      return NextResponse.json({ ok: true });
    }
    if (b.action === "faucet") {
      await fund(seed.user as Address, 200_000_000n);
      return NextResponse.json({ ok: true });
    }
    if (b.action === "memberPays") {
      const id = BigInt(b.circleId);
      const seat = Number(b.seat);
      const seatData = await upstream("eth_call", [{ to: local.circles, data: encodeFunctionData({ abi: alajoCirclesAbi, functionName: "getSeat", args: [id, seat] }) }, "latest"]);
      const member = ("0x" + String(seatData).slice(26, 66)) as Address;
      if (!seed.members.map((m) => m.toLowerCase()).includes(member.toLowerCase()) || member.toLowerCase() === seed.user.toLowerCase()) {
        return NextResponse.json({ error: "That seat is not a local test member" }, { status: 400 });
      }
      await sendAs(member, local.circles, encodeFunctionData({ abi: alajoCirclesAbi, functionName: "contribute", args: [id] }));
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (e) {
    console.error("[local]", e);
    return NextResponse.json({ error: "Local action failed" }, { status: 500 });
  }
}
