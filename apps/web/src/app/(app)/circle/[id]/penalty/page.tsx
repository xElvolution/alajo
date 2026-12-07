"use client";
import { useCallback, useMemo } from "react";
import { useCircleCtx } from "@/components/circle/CircleContext";
import { TxNote } from "@/components/circle/TxNote";
import { Ledger, LedgerKey } from "@/components/art/Ledger";
import { Button, DataNote, Heading, Meter, SeatToken, Skeleton, Tag } from "@/components/ui/kit";
import { useTx } from "@/lib/alajo/hooks";
import { useWallet } from "@/lib/alajo/wallet";
import { withdrawBond, type ActivityItem } from "@/lib/alajo/client";
import { fmtToken, ordinal } from "@/lib/alajo/format";

type Slashed = Extract<ActivityItem, { kind: "slashed" }>;

export default function Record() {
  const { circle: c, activity, refresh } = useCircleCtx();
  const { wallet } = useWallet();
  const w = useCallback(async () => { if (!wallet || !c) throw new Error("no wallet"); if (!c.me) throw new Error("no seat"); return withdrawBond(wallet, c.id, c.me.seat); }, [wallet, c]);
  const tx = useTx(w);
  const misses = useMemo(() => (activity ?? []).filter((a): a is Slashed => a.kind === "slashed"), [activity]);
  if (!c) return <div className="card h-[360px]" />;

  const me = c.me ? c.seats[c.me.seat] : null;
  const myMisses = me ? misses.filter((m) => m.seat === me.seat) : [];
  const taken = myMisses.reduce((a, m) => a + m.amount, 0n);
  const place = me && !me.collected ? c.order.indexOf(me.seat) : -1;

  return (
    <div className="space-y-12">
      <section className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-end">
        <div>
          {me ? (
            <>
              {me.missed > 0 ? <Tag tone="missed">Penalty applied</Tag> : <Tag tone="paid">Clean record</Tag>}
              <p className="mt-5 text-[15px] font-semibold text-ink-2">{me.missed > 0 ? (me.backer ? "Taken from your backer's bond" : "Taken from your bond") : (me.backer ? "Your backer's bond, untouched" : "Your bond, untouched")}</p>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-3">
                <span className={`wide-num text-[64px] sm:text-[92px] ${me.missed > 0 ? "text-missed" : "text-ink"}`}>{fmtToken(me.missed > 0 ? taken : me.bondLeft, 6, 0)}</span>
                <span className="text-[16px] font-bold text-ink-2">USDT0</span>
              </div>
              <p className="mt-3 max-w-[54ch] text-[15.5px] leading-relaxed text-ink-2">
                {me.missed > 0
                  ? `You missed ${me.missed === 1 ? `round ${myMisses.map((m) => m.round + 1).join(", ")}` : `${me.missed} rounds`}. ${me.backer ? "Your backer's bond" : "Your bond"} paid your share, and the chip moved you behind every seat with a clean record${place >= 0 ? `. You are now ${ordinal(place + 1)} in line` : ""}.`
                  : me.backer ? "You have paid every round on time. The full bond goes back to your backer when the circle completes." : "You have paid every round on time. Your full bond comes back when the circle completes."}
              </p>
            </>
          ) : (
            <>
              <p className="text-[15px] font-semibold text-ink-2">Missed payments in this circle</p>
              <div className="wide-num mt-1 text-[64px] text-ink sm:text-[92px]">{misses.length}</div>
            </>
          )}
        </div>
        {me && (
          <div className="card p-6">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[14.5px] font-bold text-ink">Bond left</span>
              <span className="num text-[15px] font-bold text-ink">{fmtToken(me.bondLeft)} of {fmtToken(c.bond)} USDT0</span>
            </div>
            <Meter className="mt-3" value={Number(me.bondLeft)} max={Number(c.bond) || 1} tone={me.missed > 0 ? "missed" : "ink"} />
            {me.bondLeft === 0n && c.phase !== "finished" && (
              <p className="mt-3 text-[13.5px] font-semibold text-missed">The bond is used up. Another miss leaves that round's pot short by your share, and it stays on your record here.</p>
            )}
            {c.phase === "finished" ? (
              <div className="mt-5">
                <Button full disabled={tx.status === "pending" || me.bondWithdrawn || me.bondLeft === 0n} onClick={async () => { const r = await tx.run(); if (r) await refresh(); }}>
                  {me.bondWithdrawn ? "Bond withdrawn" : tx.status === "pending" ? "Withdrawing" : me.backer ? `Return ${fmtToken(me.bondLeft)} USDT0 to your backer` : `Withdraw ${fmtToken(me.bondLeft)} USDT0`}
                </Button>
                <div className="mt-3"><TxNote tx={tx} /></div>
              </div>
            ) : <p className="mt-4 text-[13.5px] text-ink-3">You can withdraw what is left once every seat has collected.</p>}
          </div>
        )}
      </section>

      <section>
        <Heading title="The ajo card" lead="A tick for every payment, a cross for every miss, orange where the pot was collected." />
        <div className="mt-5">{activity ? <Ledger c={c} activity={activity} /> : <Skeleton className="h-56 w-[340px]" />}</div>
        <div className="mt-4"><LedgerKey /></div>
      </section>

      <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:gap-14">
        <section>
          <Heading title="Bonds, seat by seat" />
          <ul className="mt-3 divide-y divide-line">
            {c.seats.map((s) => (
              <li key={s.seat} className="grid grid-cols-[36px_1fr_auto] items-center gap-x-3.5 gap-y-2 py-3.5">
                <SeatToken seat={s.seat} me={s.isMe} state={s.missed > 0 ? "missed" : "plain"} />
                <div className="min-w-0">
                  <div className="text-[15px] font-bold text-ink">{s.isMe ? "You" : `Seat ${s.seat + 1}`}</div>
                  <Meter className="mt-2 max-w-[220px]" value={Number(s.bondLeft)} max={Number(c.bond) || 1} tone={s.missed > 0 ? "missed" : "ink"} />
                </div>
                <div className="text-right">
                  <div className="num text-[14.5px] font-bold text-ink">{fmtToken(s.bondLeft, 6, 0)} <span className="font-semibold text-ink-3">/ {fmtToken(c.bond, 6, 0)}</span></div>
                  <div className="mt-1 flex justify-end gap-1.5">
                    {s.collected && <Tag tone="orange">Collected</Tag>}
                    {s.missed > 0 ? <Tag tone="missed">{s.missed} missed</Tag> : <Tag tone="paid">Clean</Tag>}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section className="slab-night self-start p-6 sm:p-7">
          <Heading title="The penalty rule" size="sm" />
          <dl className="mt-4 space-y-4 text-[14.5px]">
            {[
              ["Who", "Every seat that has not paid when the round closes."],
              ["Cost", "One share, taken from that seat's bond into the pot."],
              ["Place", "Moved behind every seat with a clean record."],
              ["Decided by", "The chip's slash bits. Nobody can waive or add one."],
            ].map(([k, v]) => (
              <div key={k} className="grid grid-cols-[96px_1fr] gap-3">
                <dt className="font-bold text-ink">{k}</dt>
                <dd className="leading-relaxed text-ink-2">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
      <DataNote />
    </div>
  );
}
