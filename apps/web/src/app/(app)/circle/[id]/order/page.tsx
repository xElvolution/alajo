"use client";
import { useMemo } from "react";
import { useCircleCtx } from "@/components/circle/CircleContext";
import { DataNote, Heading, Skeleton, Tag, cx } from "@/components/ui/kit";
import { fmtToken, ordinal, shortAddr } from "@/lib/alajo/format";

type Slot = { round: number; seat: number; status: "paid" | "current" | "projected"; amount?: bigint };

export default function PayoutOrder() {
  const { circle: c, activity } = useCircleCtx();

  const slots = useMemo<Slot[]>(() => {
    if (!c) return [];
    const past: Slot[] = (activity ?? []).filter((a) => a.kind === "paidOut").map((a) => ({ round: (a as { round: number }).round, seat: (a as { seat: number }).seat, status: "paid" as const, amount: (a as { amount: bigint }).amount }));
    const start = c.phase === "open" ? 0 : c.round;
    const ahead: Slot[] = (c.phase === "open" ? c.seats.map((s) => s.seat).concat(Array.from({ length: c.size - c.joined }, (_, i) => c.joined + i)) : c.order)
      .map((seat, i) => ({ round: start + i, seat, status: i === 0 && c.phase === "running" ? "current" : "projected" }));
    return [...past, ...ahead];
  }, [c, activity]);

  if (!c) return <div className="card h-[360px]" />;
  const mineAt = c.me ? slots.find((s) => s.seat === c.me!.seat) : null;
  const deferred = c.seats.filter((s) => s.deferred && !s.collected);
  const headline = !c.me ? "Who collects, and when"
    : !mineAt ? "…"
    : mineAt.status === "paid" ? `You collected in round ${mineAt.round + 1}`
    : mineAt.status === "current" ? "You collect this round"
    : `You collect in round ${mineAt.round + 1}`;

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_380px] lg:gap-14">
      <section>
        <h2 className="wide text-[34px] text-ink sm:text-[44px]">{headline}</h2>
        <p className="mt-3 max-w-[58ch] text-[15.5px] leading-relaxed text-ink-2">
          {!c.me ? "Seat order is payout order. It was locked as each seat was taken, and the contract has no function to reorder it."
            : mineAt?.status === "paid" ? "Keep paying each round until every seat has had its turn. Your bond comes back at the end."
            : c.seats[c.me.seat].deferred ? "You missed a round, so the chip moved you behind every seat with a clean record."
            : `You hold seat ${c.me.seat + 1}. If every seat pays on time, this is when the pot comes to you.`}
        </p>

        {activity == null ? <Skeleton className="mt-8 h-72 w-full" /> : (
          <ol className="relative mt-8">
            <span className="absolute bottom-6 left-[27px] top-6 w-[2px] bg-line" aria-hidden />
            {slots.map((s, i) => {
              const seat = c.seats[s.seat];
              const me = seat?.isMe;
              return (
                <li key={`${s.round}-${s.seat}-${i}`} className={cx("relative grid grid-cols-[56px_1fr_auto] items-center gap-4 rounded-[12px] px-0 py-3 sm:gap-5", me && s.status !== "paid" && "bg-wash")}>
                  <span className={cx("relative z-10 mx-auto flex h-14 w-14 flex-col items-center justify-center rounded-[12px] leading-none",
                    s.status === "paid" ? "bg-ink text-paper" : s.status === "current" ? "bg-orange text-on-orange" : "border-[1.5px] border-line-2 bg-paper text-ink")}>
                    <span className="text-[11.5px] font-bold">round</span>
                    <span className="wide-num mt-0.5 text-[20px]">{s.round + 1}</span>
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-[16px] font-bold text-ink">{me ? "You" : seat ? `Seat ${s.seat + 1}` : `Seat ${s.seat + 1}, still open`}</div>
                    <div className="mono truncate text-ink-3">{seat ? shortAddr(seat.member) : "Waiting for a member"}</div>
                  </div>
                  <div className="pr-3 text-right">
                    {s.status === "paid" ? (
                      <><div className="num text-[15px] font-bold text-ink">{fmtToken(s.amount ?? 0n)}</div><div className="text-[12.5px] text-ink-3">collected</div></>
                    ) : s.status === "current" ? <Tag tone="orange">This round</Tag>
                      : <span className="text-[13.5px] font-semibold text-ink-2">{ordinal(i + 1)} in line</span>}
                    {seat?.deferred && s.status !== "paid" && <div className="mt-1"><Tag tone="missed">Moved back</Tag></div>}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        <DataNote className="mt-6" />
      </section>

      <aside className="space-y-8 lg:pt-2">
        <section className="slab-night p-6">
          <Heading title="How the chip picks" size="sm" />
          <ol className="mt-4 space-y-4">
            {[
              "Seats that have already collected are skipped.",
              "The lowest seat number with a clean record collects next.",
              "Seats that missed a round wait until every clean seat has collected, then go in seat order.",
            ].map((t, i) => (
              <li key={i} className="flex gap-3 text-[14.5px] leading-relaxed text-ink-2">
                <span className="wide-num flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] bg-sand text-[14px] text-ink">{i + 1}</span>
                {t}
              </li>
            ))}
          </ol>
          <p className="mt-5 border-t border-line pt-4 text-[13px] leading-relaxed text-ink-3">This order is projected by running the same netlist that is taped out on X Layer. On chain, only the chip&apos;s answer at close moves money.</p>
        </section>
        {deferred.length > 0 && (
          <section>
            <Heading title="Moved to the back" size="sm" />
            <ul className="mt-3 space-y-2">
              {deferred.map((s) => (
                <li key={s.seat} className="flex items-center justify-between gap-3 rounded-[8px] border border-line px-3.5 py-3">
                  <span className="text-[14.5px] font-bold text-ink">{s.isMe ? "You" : `Seat ${s.seat + 1}`}</span>
                  <Tag tone="missed">{s.missed} missed</Tag>
                </li>
              ))}
            </ul>
          </section>
        )}
      </aside>
    </div>
  );
}
