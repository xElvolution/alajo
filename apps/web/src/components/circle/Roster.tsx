"use client";
import type { CircleView } from "@/lib/alajo/client";
import { shortAddr } from "@/lib/alajo/format";
import { SeatToken, Tag } from "@/components/ui/kit";

/** This round, seat by seat: who has paid and who has not yet. */
export function Roster({ c }: { c: CircleView }) {
  return (
    <ul className="divide-y divide-line">
      {c.seats.map((s) => (
        <li key={s.seat} className="flex items-center gap-3 py-3">
          <SeatToken seat={s.seat} me={s.isMe} state={s.collected ? "collected" : c.nextRecipient === s.seat ? "next" : s.deferred ? "missed" : "plain"} />
          <div className="min-w-0 flex-1">
            <div className="text-[15px] font-bold text-ink">{s.isMe ? "You" : `Seat ${s.seat + 1}`}</div>
            <div className="mono truncate text-ink-3">{shortAddr(s.member)}{s.backer && <span className="ml-2 font-sans text-[12px] font-bold text-ember">{s.backedByMe ? "Backed by you" : "Backed"}</span>}</div>
          </div>
          {s.paidThisRound ? <Tag tone="paid">Paid</Tag> : <Tag>Not yet</Tag>}
        </li>
      ))}
    </ul>
  );
}
