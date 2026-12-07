"use client";
import type { CircleView } from "@/lib/alajo/client";
import { roundsCovered, seatExposure } from "@/lib/alajo/bonds";
import { fmtToken, shortAddr } from "@/lib/alajo/format";
import { Arrow, Heading, SeatToken, Tag } from "@/components/ui/kit";

/**
 * Each seat's bond and what the rest of the circle could lose to it, worst case: the seat stops paying the
 * moment it has collected. Zero everywhere means every seat that keeps paying collects a whole pot.
 */
export function BondCover({ c }: { c: CircleView }) {
  if (c.phase === "finished" || c.seats.length === 0) return null;
  const rows = c.seats.map((s) => ({ s, exp: seatExposure(c, s) }));
  const worst = rows.reduce((m, r) => (r.exp > m ? r.exp : m), 0n);
  const full = worst === 0n;
  const mine = c.seats.find((s) => s.backedByMe);
  return (
    <section>
      <Heading
        title="Bonds and cover"
        lead={full
          ? `Full cover. Every bond can pay all the rounds its seat still owes, so every seat that keeps paying collects a whole pot.`
          : `Bonds of ${fmtToken(c.bond, 6, 0)} USDT0 cover ${roundsCovered(c.contribution, c.bond)} missed ${roundsCovered(c.contribution, c.bond) === 1 ? "round" : "rounds"}. Where a seat could still owe more than its bond, the gap is shown.`}
        action={full ? <Tag tone="paid">Full cover</Tag> : <Tag tone="missed">Partial cover</Tag>}
      />
      <ul className="mt-4 divide-y divide-line border-y border-line">
        {rows.map(({ s, exp }) => (
          <li key={s.seat} className="flex items-center gap-3 py-3">
            <SeatToken seat={s.seat} me={s.isMe} state={s.collected ? "collected" : s.deferred ? "missed" : "plain"} size={32} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[14.5px] font-bold text-ink">
                {s.isMe ? "You" : `Seat ${s.seat + 1}`}
                {s.backer && <span className="ml-2 text-[12px] font-bold text-ember">{s.backedByMe ? "Backed by you" : `Backed by ${shortAddr(s.backer)}`}</span>}
              </div>
              <div className="num text-[13px] text-ink-3">bond {fmtToken(s.bondLeft, 6, 0)} of {fmtToken(c.bond, 6, 0)} USDT0</div>
            </div>
            <span className={`num shrink-0 text-right text-[13.5px] font-bold ${exp === 0n ? "text-paid" : "text-missed"}`}>
              {exp === 0n ? "Covered" : `Up to ${fmtToken(exp, 6, 0)} short`}
            </span>
          </li>
        ))}
      </ul>
      {mine && <Arrow href={`/circle/${c.id}/back?member=${mine.member}`} className="mt-4">The seat you back</Arrow>}
    </section>
  );
}
