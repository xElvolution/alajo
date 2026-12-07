"use client";
import Link from "next/link";
import type { CircleView } from "@/lib/alajo/client";
import { fmtPeriod, fmtToken } from "@/lib/alajo/format";
import { CircleRing, ringSeats } from "@/components/art/CircleRing";
import { Segments, Tag, cx } from "@/components/ui/kit";

function status(c: CircleView) {
  if (c.phase === "open") return <Tag tone="orange">{c.size - c.joined} open</Tag>;
  if (c.phase === "finished") return <Tag tone="paid">Complete</Tag>;
  if (c.me && !c.me.paidThisRound) return <Tag tone="orange">Payment due</Tag>;
  if (c.me?.roundsUntilMine === 0) return <Tag tone="orange">Your pot next</Tag>;
  return <Tag>Round {c.round + 1} of {c.size}</Tag>;
}

function turnLine(c: CircleView) {
  if (!c.me) return null;
  const t = c.me.roundsUntilMine;
  return t == null ? "You have collected" : t === 0 ? "You collect this round" : `You collect in ${t} round${t === 1 ? "" : "s"}`;
}

/** Circles as rows of a ledger: a small ring, the name and terms, progress through the rounds, status. */
export function CircleRows({ list, hrefFor }: { list: CircleView[]; hrefFor?: (c: CircleView) => string }) {
  return (
    <ul className="card divide-y divide-line overflow-hidden">
      {list.map((c) => (
        <li key={c.id.toString()}>
          <Link href={hrefFor?.(c) ?? `/circle/${c.id}`} className="group grid grid-cols-[52px_1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-4 transition-colors hover:bg-sand/60 sm:grid-cols-[56px_1.4fr_1fr_auto] sm:px-5">
            <div className="w-[52px] sm:w-14"><CircleRing seats={ringSeats(c).map((s) => ({ ...s, paid: false }))} size={56} labels={false} /></div>
            <div className="col-span-2 min-w-0 sm:col-span-1">
              <div className="truncate text-[16px] font-bold text-ink">{c.name}</div>
              <div className="num mt-0.5 truncate text-[13.5px] text-ink-2">{fmtToken(c.contribution, 6, 0)} USDT0 {fmtPeriod(c.period)} · pot {fmtToken(c.fullPot, 6, 0)}</div>
            </div>
            <div className="col-span-2 row-start-2 sm:col-span-1 sm:row-start-auto">
              <Segments value={c.phase === "open" ? c.joined : c.round} max={c.size} current={c.phase === "running"} />
              <div className="mt-1.5 text-[12.5px] text-ink-3">
                {c.phase === "open" ? `${c.joined} of ${c.size} seats taken` : turnLine(c) ?? `${c.round} of ${c.size} pots paid out`}
              </div>
            </div>
            <div className="col-start-3 row-start-2 flex items-center gap-3 self-start justify-self-end sm:col-start-auto sm:row-start-auto sm:self-center">
              {status(c)}
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="hidden text-ink-3 transition-transform group-hover:translate-x-0.5 sm:block"><path d="m9.5 6 6 6-6 6" /></svg>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** An open circle shown as its seat strip: taken seats solid, the seat you would take in orange, the rest dashed. */
export function OpenSeatCard({ c, href }: { c: CircleView; href?: string }) {
  return (
    <Link href={href ?? `/circle/${c.id}/join`} className="card group flex flex-col p-5 transition-colors hover:border-line-2">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate text-[16.5px] font-bold text-ink">{c.name}</div>
          <div className="num mt-0.5 text-[13.5px] text-ink-2">{fmtToken(c.contribution, 6, 0)} USDT0 {fmtPeriod(c.period)}</div>
        </div>
        <Tag tone="orange">Seat {c.joined + 1} free</Tag>
      </div>
      <div className="mt-5 flex gap-1.5">
        {Array.from({ length: c.size }, (_, i) => (
          <span key={i} className={cx("num flex h-9 flex-1 items-center justify-center rounded-[6px] text-[12.5px] font-bold",
            i < c.joined ? "bg-ink text-paper" : i === c.joined ? "bg-orange text-on-orange" : "border-[1.5px] border-dashed border-line-2 text-ink-3")}>{i + 1}</span>
        ))}
      </div>
      <div className="mt-4 flex items-end justify-between gap-3 border-t border-line pt-4">
        <div>
          <div className="text-[12.5px] text-ink-3">Your pot, round {c.joined + 1}</div>
          <div className="wide-num mt-1 text-[26px] text-ink">{fmtToken(c.fullPot, 6, 0)}<span className="ml-1.5 font-sans text-[13px] font-bold tracking-normal text-ink-2">USDT0</span></div>
        </div>
        <span className="text-[14px] font-bold text-ink underline decoration-orange decoration-2 underline-offset-4">Take the seat</span>
      </div>
    </Link>
  );
}
