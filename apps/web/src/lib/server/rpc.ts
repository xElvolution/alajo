import "server-only";
import seed from "@alajo/chain/data/local-seed.json";

const requested = process.env.NEXT_PUBLIC_ALAJO_NETWORK;
export const LOCAL = requested === "xlayer" || requested === "local" ? requested === "local" : process.env.NEXT_PUBLIC_ALAJO_HOSTED !== "1";
/** The local fork node on a developer machine, X Layer mainnet everywhere else. */
export const UPSTREAM = process.env.ALAJO_RPC_URL || (LOCAL ? "http://127.0.0.1:8546" : "https://rpc.xlayer.tech");

/** Wallets the local fork node may sign for: the seeded test user and the seeded circle members. */
export function allowedSenders(): Set<string> {
  return new Set([seed.user, ...seed.members].map((a) => a.toLowerCase()));
}

let id = 1;
export async function upstream(method: string, params: unknown[] = []) {
  const r = await fetch(UPSTREAM, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: id++, method, params }),
    cache: "no-store",
  });
  const j = await r.json();
  if (j.error) throw Object.assign(new Error("upstream"), { rpc: j.error });
  return j.result;
}
