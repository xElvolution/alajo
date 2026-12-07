import { NextResponse } from "next/server";
import { allowedSenders, LOCAL, UPSTREAM } from "@/lib/server/rpc";

export const dynamic = "force-dynamic";

const READ = new Set([
  "eth_chainId", "eth_blockNumber", "eth_call", "eth_estimateGas", "eth_getBalance", "eth_getBlockByNumber", "eth_getBlockByHash",
  "eth_getCode", "eth_getLogs", "eth_getTransactionReceipt", "eth_getTransactionByHash", "eth_gasPrice", "eth_maxPriorityFeePerGas",
  "eth_feeHistory", "eth_getTransactionCount", "net_version",
]);

type Req = { jsonrpc: "2.0"; id: number | string; method: string; params?: unknown[] };

/** Plain revert names survive (so the UI can say what the chip refused); everything else is masked. */
function mask(err: { message?: string; data?: unknown } | undefined) {
  const text = `${err?.message ?? ""} ${typeof err?.data === "string" ? err.data : JSON.stringify(err?.data ?? "")}`;
  const name = /(BadParams|NotOpen|AlreadyJoined|NotRunning|NotMember|Rejected|TooEarly|NotFinished|NothingToWithdraw|TransferFailed|Reentrancy|BadChip|NotNamed|NotBondOwner)/.exec(text)?.[1];
  return { code: -32000, message: name ? `reverted: ${name}` : "request failed", errorName: name, data: typeof err?.data === "string" && err.data.startsWith("0x") ? err.data : undefined };
}

async function handle(r: Req) {
  if (!r || typeof r.method !== "string") return { jsonrpc: "2.0", id: r?.id ?? null, error: { code: -32600, message: "bad request" } };
  const sending = r.method === "eth_sendTransaction";
  if (!READ.has(r.method) && !(sending && LOCAL)) return { jsonrpc: "2.0", id: r.id, error: { code: -32601, message: "method not allowed" } };
  if (sending) {
    const from = String((r.params?.[0] as { from?: string })?.from ?? "").toLowerCase();
    if (!allowedSenders().has(from)) return { jsonrpc: "2.0", id: r.id, error: { code: -32000, message: "sender not allowed" } };
  }
  try {
    const res = await fetch(UPSTREAM, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(r), cache: "no-store" });
    const j = await res.json();
    if (j.error) {
      console.error("[rpc]", r.method, j.error);
      return { jsonrpc: "2.0", id: r.id, error: mask(j.error) };
    }
    return j;
  } catch (e) {
    console.error("[rpc] upstream down", e);
    return { jsonrpc: "2.0", id: r.id, error: { code: -32000, message: "network unavailable" } };
  }
}

export async function POST(req: Request) {
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "bad request" }, { status: 400 }); }
  const out = Array.isArray(body) ? await Promise.all(body.map((b) => handle(b as Req))) : await handle(body as Req);
  return NextResponse.json(out);
}
