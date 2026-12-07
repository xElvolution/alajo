"use client";
import { useCallback, useMemo } from "react";
import { useCircleCtx } from "@/components/circle/CircleContext";
import { TxNote } from "@/components/circle/TxNote";
import { LocalPanel } from "@/components/circle/LocalPanel";
import { Need } from "@/components/circle/Need";
import { Button, ButtonLink, DataNote, Item, Tag } from "@/components/ui/kit";
import { useTx } from "@/lib/alajo/hooks";
import { useWallet } from "@/lib/alajo/wallet";
import { closeRound, type ActivityItem } from "@/lib/alajo/client";
import { decodeOutputs } from "@/lib/alajo/chip";
import { fmtDuration, fmtToken } from "@/lib/alajo/format";
import { DEPLOYMENT, WALLET_CTA } from "@/lib/alajo/network";

type PaidOut = Extract<ActivityItem, { kind: "paidOut" }>;
type Closed = Extract<ActivityItem, { kind: "roundClosed" }>;
type Slashed = Extract<ActivityItem, { kind: "slashed" }>;
const FEE_PCT = `${(DEPLOYMENT?.feeBps ?? 0) / 100}%`;

/** Perforated tear line between the two halves of a ticket. */
function Tear() {
  return (
    <div className="relative h-0" aria-hidden>
      <span className="absolute -left-[13px] -top-[12px] h-6 w-6 rounded-full border border-line bg-paper [clip-path:inset(0_0_0_50%)]" />
      <span className="absolute -right-[13px] -top-[12px] h-6 w-6 rounded-full border border-line bg-paper [clip-path:inset(0_50%_0_0)]" />
      <div className="mx-5 border-t-2 border-dashed border-line-2" />
    </div>
  );
}

export default function Payout() {
  const { circle: c, activity, now, refresh } = useCircleCtx();
  const { wallet, connect } = useWallet();
  const close = useCallback(async () => { if (!wallet || !c) throw new Error("no wallet"); return closeRound(wallet, c.id); }, [wallet, c]);
  const tx = useTx(close);

  const mine = useMemo(() => {
    if (!c?.me || !activity) return null;
    const p = activity.find((a): a is PaidOut => a.kind === "paidOut" && a.seat === c.me!.seat);
    if (!p) return null;
    const closed = activity.find((a): a is Closed => a.kind === "roundClosed" && a.round === p.round);
    const slashed = activity.filter((a): a is Slashed => a.kind === "slashed" && a.round === p.round);
    return { p, closed, slashed };
  }, [c, activity]);

  if (!c) return <div className="card h-[360px]" />;
  if (!wallet) return <Need title="Use a wallet to see your payout" body="Payouts go to the wallet that holds the seat." action={<Button onClick={connect}>{WALLET_CTA}</Button>} />;
  if (!c.me) return <Need title="You are not in this circle" body="Only seat holders collect a pot." action={<ButtonLink href="/circles">Find a circle</ButtonLink>} />;

  const left = now && c.roundDue ? c.roundDue - now : null;
  const due = c.phase === "running" && left != null && left <= 0;
  const feeOf = (v: bigint) => (v * BigInt(DEPLOYMENT?.feeBps ?? 0)) / 10_000n;
  const closePanel = c.phase === "running" && (
    <section className={due ? "slab-night p-6 sm:p-7" : "card p-6 sm:p-7"}>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h3 className="text-[16px] font-bold text-ink">Round {c.round + 1} closes</h3>
        <span className="num text-[16px] font-bold text-ink">{left == null ? "…" : left > 0 ? `in ${fmtDuration(left)}` : "now"}</span>
      </div>
      <p className="mt-2 text-[14px] leading-relaxed text-ink-2">{due ? "It is due. Anyone can close it: seats that did not pay are covered from their bond and moved back, and the chip pays the next seat." : "It closes early, inside the last payment's transaction, if every seat pays."}</p>
      {due && (
        <Button tone="ink" full className="mt-5" disabled={tx.status === "pending"} onClick={async () => { const r = await tx.run(); if (r) await refresh(); }}>
          {tx.status === "pending" ? "Closing" : "Close round and pay out"}
        </Button>
      )}
      <div className="mt-3"><TxNote tx={tx} /></div>
    </section>
  );

  if (mine) {
    const { p, closed, slashed } = mine;
    const o = closed ? decodeOutputs(closed.outputs) : null;
    const covered = slashed.reduce((a, s) => a + s.amount, 0n);
    return (
      <div className="grid gap-8 lg:grid-cols-[minmax(0,520px)_1fr] lg:items-start lg:gap-12">
        <article className="card overflow-hidden" aria-label="Payout receipt">
          <div className="slab-orange rounded-none p-6 sm:p-8">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[15px] font-bold text-ink">Round {p.round + 1} pot</span>
              <Tag tone="paid">Received</Tag>
            </div>
            <p className="mt-6 text-[15px] font-semibold text-ink-2">You received</p>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-3">
              <span className="wide-num text-[64px] text-ink sm:text-[88px]">{fmtToken(p.amount)}</span>
              <span className="text-[16px] font-bold text-ink-2">USDT0</span>
            </div>
            <p className="mt-3 text-[14.5px] leading-relaxed text-ink-2">Sent straight to your wallet by the contract in the transaction that closed round {p.round + 1}. Nobody held it in between.</p>
          </div>
          <div className="px-6 pb-2 pt-4 sm:px-8">
            <div className="divide-y divide-line">
              <Item label="Pot" value={`${fmtToken(p.amount + p.fee)} USDT0`} />
              {covered > 0n && <Item label="Covered by bonds" value={`${fmtToken(covered)} USDT0`} hint="Seats that missed this round" />}
              <Item label={`Fee (${FEE_PCT})`} value={`${fmtToken(p.fee)} USDT0`} />
              <Item label="You received" value={`${fmtToken(p.amount)} USDT0`} strong />
            </div>
          </div>
          <Tear />
          <div className="px-6 py-5 sm:px-8">
            <div className="grid grid-cols-2 gap-4 text-[13px]">
              <div><div className="text-ink-3">Block</div><div className="num mt-0.5 font-bold text-ink">{p.block.toString()}</div></div>
              <div><div className="text-ink-3">Transaction</div><div className="mono mt-0.5 text-ink">{p.tx.slice(0, 10)}…{p.tx.slice(-6)}</div></div>
            </div>
            {o && (
              <div className="mt-4 rounded-[8px] bg-sand p-3.5">
                <div className="text-[13px] font-bold text-ink">The chip&apos;s answer at close</div>
                <div className="mono mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-ink-2">
                  <span>payout={o.payout ? 1 : 0}</span><span>recipient=seat {o.recipient + 1}</span><span>missed={o.slash ? popSeats(o.slash) : "none"}</span><span>done={o.done ? 1 : 0}</span>
                </div>
              </div>
            )}
          </div>
        </article>
        <div className="space-y-6">
          <div>
            <h2 className="wide text-[28px] text-ink">What happens now</h2>
            <p className="mt-3 max-w-[48ch] text-[15px] leading-relaxed text-ink-2">You still pay each round until every seat has collected; the others are counting on you as you counted on them. Your bond comes back at the end, less any missed shares.</p>
          </div>
          {closePanel}
          <LocalPanel />
          <DataNote />
        </div>
      </div>
    );
  }

  const turn = c.me.roundsUntilMine;
  const fee = feeOf(c.fullPot);
  const expect = c.fullPot - fee;
  return (
    <div className="grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:items-start lg:gap-12">
      <section>
        <p className="text-[15px] font-semibold text-ink-2">Your pot</p>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-3">
          <span className="wide-num text-[68px] text-ink sm:text-[104px]">{fmtToken(expect)}</span>
          <span className="text-[16px] font-bold text-ink-2">USDT0</span>
        </div>
        <p className="mt-3 max-w-[52ch] text-[15.5px] leading-relaxed text-ink-2">
          {c.phase === "open" ? "Rounds start once every seat is taken."
            : turn === 0 ? `You are next. The pot comes to you when round ${c.round + 1} closes.`
            : `Expected in round ${c.round + 1 + (turn ?? 0)}, ${turn} round${turn === 1 ? "" : "s"} from now, if every seat pays.`}
        </p>
        <div className="mt-8 flex flex-wrap items-stretch gap-2 text-ink" aria-label="How the pot adds up">
          {[
            [`${c.size}`, "seats"],
            ["×", null],
            [fmtToken(c.contribution, 6, 0), "USDT0 each"],
            ["−", null],
            [fmtToken(fee), `${FEE_PCT} fee`],
            ["=", null],
            [fmtToken(expect), "to you"],
          ].map(([v, l], i) => l == null
            ? <span key={i} className="wide-num flex items-center px-0.5 text-[22px] text-ink-3">{v}</span>
            : <span key={i} className={`flex flex-col justify-center rounded-[8px] px-3.5 py-2.5 ${i === 6 ? "bg-orange text-on-orange" : "bg-sand"}`}>
                <span className="wide-num text-[20px]">{v}</span>
                <span className={`mt-1 text-[12px] font-semibold ${i === 6 ? "text-on-orange" : "text-ink-3"}`}>{l}</span>
              </span>)}
        </div>
        <p className="mt-4 text-[13.5px] text-ink-3">Missed shares are covered from the missing seat&apos;s bond while it lasts. When every bond has full cover, your pot is whole.</p>
      </section>
      <div className="space-y-6">
        {closePanel}
        <LocalPanel />
        <DataNote />
      </div>
    </div>
  );
}

function popSeats(mask: number) {
  const out: number[] = [];
  for (let i = 0; i < 8; i++) if ((mask >> i) & 1) out.push(i + 1);
  return out.map((s) => `seat ${s}`).join(", ");
}
