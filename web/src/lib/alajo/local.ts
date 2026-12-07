"use client";
/**
 * Local fork helpers. Only work when NEXT_PUBLIC_ALAJO_NETWORK is local; the server route refuses otherwise.
 * Used by the "Local fork" panel so the other seats of a test circle can act, and to move chain time.
 */
async function call(body: Record<string, unknown>) {
  const r = await fetch("/api/local", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(j.error || "Local action failed");
  return j;
}
/** Another seat of the circle pays this round (a seeded test member, signed by the fork node). */
export const memberPays = (circleId: bigint, seat: number) => call({ action: "memberPays", circleId: circleId.toString(), seat });
/** Moves chain time forward, for example past a round's due time. */
export const advanceTime = (seconds: number) => call({ action: "advance", seconds });
/** Sends test USDT0 and OKB to the local user wallet. */
export const faucet = () => call({ action: "faucet" });
