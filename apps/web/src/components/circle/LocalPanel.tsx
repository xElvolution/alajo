"use client";
import { useState } from "react";
import { IS_LOCAL } from "@/lib/alajo/network";
import { advanceTime, memberPays } from "@/lib/alajo/local";
import { fmtDuration } from "@/lib/alajo/format";
import { useCircleCtx } from "./CircleContext";
import { Button } from "@/components/ui/kit";

/**
 * Local fork only. The other seats of a test circle are wallets on this machine; these buttons let one person
 * play their part (a real transaction each) and move chain time to a deadline.
 */
export function LocalPanel() {
  const { circle, now, refresh } = useCircleCtx();
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  if (!IS_LOCAL || !circle || circle.phase !== "running") return null;
  const unpaid = circle.seats.filter((s) => !s.paidThisRound && !s.isMe);
  const left = now && circle.roundDue ? circle.roundDue - now : null;
  if (!unpaid.length && !(left != null && left > 0)) return null;
  const act = async (key: string, fn: () => Promise<unknown>) => {
    setBusy(key); setErr(null);
    try { await fn(); await refresh(); } catch { setErr("That test action did not go through. Try again."); } finally { setBusy(null); }
  };
  return (
    <section className="rounded-[12px] border-[1.5px] border-dashed border-line-2 p-4 sm:p-5">
      <h3 className="text-[15px] font-bold text-ink">Test controls</h3>
      <p className="mt-1 text-[13.5px] text-ink-2">On this local fork the other seats are test wallets. Play their part, or move time to the deadline.</p>
      <div className="mt-3.5 flex flex-wrap gap-2">
        {unpaid.map((s) => (
          <Button key={s.seat} size="sm" tone="line" disabled={!!busy} onClick={() => act(`p${s.seat}`, () => memberPays(circle.id, s.seat))}>
            {busy === `p${s.seat}` ? "Paying" : `Seat ${s.seat + 1} pays`}
          </Button>
        ))}
        {left != null && left > 0 && (
          <Button size="sm" tone="line" disabled={!!busy} onClick={() => act("t", () => advanceTime(left + 60))}>
            {busy === "t" ? "Moving time" : `Skip ${fmtDuration(left)}`}
          </Button>
        )}
      </div>
      {err && <p className="mt-3 text-[13.5px] font-semibold text-missed">{err}</p>}
    </section>
  );
}
