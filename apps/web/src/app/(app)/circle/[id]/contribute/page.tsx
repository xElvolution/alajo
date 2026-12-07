"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useCircleCtx } from "@/components/circle/CircleContext";
import { Roster } from "@/components/circle/Roster";
import { TxNote } from "@/components/circle/TxNote";
import { LocalPanel } from "@/components/circle/LocalPanel";
import { Need } from "@/components/circle/Need";
import { Arrow, Button, ButtonLink, DataNote, Heading, Item, Segments } from "@/components/ui/kit";
import { useTokenBalance, useTx } from "@/lib/alajo/hooks";
import { useWallet } from "@/lib/alajo/wallet";
import { contribute, tokenAllowance } from "@/lib/alajo/client";
import { previewPayment } from "@/lib/alajo/chip";
import { fmtDuration, fmtToken } from "@/lib/alajo/format";
import { faucet } from "@/lib/alajo/local";
import { DEPLOYMENT, IS_LOCAL, WALLET_CTA } from "@/lib/alajo/network";

const FEE = `${(DEPLOYMENT?.feeBps ?? 0) / 100}%`;

export default function Contribute() {
  const { circle: c, now, refresh } = useCircleCtx();
  const { wallet, connect } = useWallet();
  const bal = useTokenBalance();
  const [needsApproval, setNeedsApproval] = useState<boolean | null>(null);
  const before = useRef<{ round: number; collected: boolean } | null>(null);
  const [result, setResult] = useState<null | { closed: boolean; mine: boolean; round: number }>(null);

  const pay = useCallback(async () => {
    if (!wallet || !c) throw new Error("no wallet");
    before.current = { round: c.round, collected: !!c.me && c.seats[c.me.seat].collected };
    return contribute(wallet, c.id, c.contribution);
  }, [wallet, c]);
  const tx = useTx(pay);

  useEffect(() => {
    if (!wallet || !c) return;
    tokenAllowance(wallet.address).then((a) => setNeedsApproval(a < c.contribution)).catch(() => setNeedsApproval(null));
  }, [wallet, c, tx.status]);

  useEffect(() => {
    if (tx.status !== "done" || result || !before.current || !c?.me) return;
    const closed = c.round > before.current.round;
    const mine = closed && c.seats[c.me.seat].collected && !before.current.collected;
    if (closed || c.me.paidThisRound) setResult({ closed, mine, round: before.current.round });
  }, [tx.status, c, result]);

  const preview = useMemo(() => (c?.me ? previewPayment(c.state, c.me.seat, c.size) : null), [c]);

  if (!c) return <div className="card h-[360px]" />;
  if (!wallet) return <Need title="Use a wallet to pay" body="Your seat is tied to a wallet." action={<Button onClick={connect}>{WALLET_CTA}</Button>} />;
  if (c.phase === "open") return <Need title="Rounds have not started" body={`Payments open when all ${c.size} seats are taken. ${c.size - c.joined} still open.`} action={<ButtonLink href={`/circle/${c.id}`}>Back to circle</ButtonLink>} />;
  if (c.phase === "finished" && !result) return <Need title="This circle is complete" body="Every seat has collected. Take back your bond from the record." action={<ButtonLink href={`/circle/${c.id}/penalty`}>Open record</ButtonLink>} />;
  if (!c.me) return <Need title="You are not in this circle" body="Only seat holders pay into a round." action={<ButtonLink href="/circles">Find a circle with open seats</ButtonLink>} />;

  const left = now && c.roundDue ? c.roundDue - now : null;
  const low = bal.data != null && bal.data < c.contribution;
  const paidCount = c.seats.filter((s) => s.paidThisRound).length;

  if (result) {
    return (
      <div className="mx-auto max-w-[560px] text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[20px] bg-paid text-paper">
          <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
        </div>
        <h2 className="wide mt-6 text-[34px] text-ink sm:text-[42px]">{result.mine ? "Paid, and the pot is yours" : result.closed ? "Paid. The round closed" : "Paid for this round"}</h2>
        <p className="mx-auto mt-3 max-w-[44ch] text-[15.5px] leading-relaxed text-ink-2">
          {result.mine ? "Yours was the last payment, so the chip closed the round and sent you the pot in the same transaction."
            : result.closed ? "Yours was the last payment, so the chip closed the round and paid the next seat."
            : `The chip marked seat ${c.me.seat + 1} as paid for round ${result.round + 1}.`}
        </p>
        <div className="mt-5 flex justify-center"><TxNote tx={tx} /></div>
        <div className="mt-8 flex flex-col justify-center gap-2.5 sm:flex-row">
          {result.mine ? <ButtonLink href={`/circle/${c.id}/payout`}>See your payout</ButtonLink> : <ButtonLink href={`/circle/${c.id}`}>Back to circle</ButtonLink>}
          <ButtonLink href={`/circle/${c.id}/order`} tone="line">Payout order</ButtonLink>
        </div>
      </div>
    );
  }

  if (c.me.paidThisRound) {
    const waiting = c.size - paidCount;
    return (
      <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-start">
        <section className="slab-night p-6 sm:p-8">
          <p className="text-[15px] font-semibold text-ink-2">Round {c.round + 1}</p>
          <h2 className="wide mt-2 text-[40px] text-ink sm:text-[48px]">You have paid</h2>
          <p className="mt-3 text-[15.5px] leading-relaxed text-ink-2">
            {waiting} seat{waiting === 1 ? "" : "s"} still to pay. The round closes when everyone has paid
            {left != null ? (left > 0 ? `, or in ${fmtDuration(left)}.` : ". It is due now, so anyone can close it.") : "."}
          </p>
          <Segments className="mt-6" value={paidCount} max={c.size} tall />
          <ButtonLink href={`/circle/${c.id}/order`} tone="ink" className="mt-7">See who collects</ButtonLink>
        </section>
        <div className="space-y-6">
          <section><Heading title="This round" size="sm" /><div className="mt-2"><Roster c={c} /></div></section>
          <LocalPanel />
        </div>
      </div>
    );
  }

  const recipient = preview?.recipient != null ? c.seats[preview.recipient] : null;

  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-start">
      <section className="card overflow-hidden">
        <div className="p-6 sm:p-8">
          <p className="text-[15px] font-semibold text-ink-2">You pay for round {c.round + 1}</p>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-3">
            <span className="wide-num text-[68px] text-ink sm:text-[96px]">{fmtToken(c.contribution, 6, 0)}</span>
            <span className="text-[16px] font-bold text-ink-2">USDT0</span>
          </div>
          <div className="mt-6 divide-y divide-line border-y border-line">
            <Item label="From your wallet" value={bal.data != null ? `${fmtToken(bal.data)} USDT0` : "…"} hint="Balance before paying" />
            <Item label="Into" value={`${c.name}, seat ${c.me.seat + 1}`} />
            <Item label="Round closes" value={left == null ? "…" : left > 0 ? `in ${fmtDuration(left)}` : "Due now"} />
          </div>
        </div>
        <div className="border-t border-line bg-sand px-6 py-5 sm:px-8">
          <div className="flex items-center gap-2 text-[14px] font-bold text-ink">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><rect x="7" y="7" width="10" height="10" rx="1.5" /><path d="M10 3.5V7M14 3.5V7M10 17v3.5M14 17v3.5M3.5 10H7M3.5 14H7M17 10h3.5M17 14h3.5" strokeLinecap="round" /></svg>
            What the chip will do with this payment
          </div>
          <p className="mt-2 text-[14.5px] leading-relaxed text-ink-2">
            {!preview?.accepted ? "The chip would not accept a payment from this seat right now."
              : preview.closes ? <>Yours is the last payment. The round closes in the same transaction and {fmtToken(c.fullPot, 6, 0)} USDT0, less the {FEE} fee, goes to <b className="text-ink">{recipient?.isMe ? "you" : `seat ${(recipient?.seat ?? 0) + 1}`}</b>.</>
              : <>It marks seat {c.me.seat + 1} as paid. The pot moves when the last seat pays, or when the round is closed after it is due.</>}
          </p>
        </div>
        <div className="p-6 sm:p-8">
          {low && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-missed/30 bg-missed/8 p-3.5">
              <span className="text-[14px] font-semibold text-missed">Not enough USDT0 for this payment.</span>
              {IS_LOCAL && <Button size="sm" tone="line" onClick={async () => { await faucet(); await bal.refresh(); }}>Get test USDT0</Button>}
            </div>
          )}
          <Button full disabled={tx.status === "pending" || low || !preview?.accepted} onClick={async () => { const r = await tx.run(); if (r) await refresh(); }}>
            {tx.status === "pending" ? (needsApproval ? "Approving and paying" : "Paying") : `Pay ${fmtToken(c.contribution, 6, 0)} USDT0`}
          </Button>
          {needsApproval && tx.status !== "pending" && <p className="mt-2.5 text-center text-[13px] text-ink-3">Your wallet asks once to let Alajo move USDT0, then confirms the payment.</p>}
          <div className="mt-3"><TxNote tx={tx} /></div>
          <DataNote className="mt-4" />
        </div>
      </section>

      <div className="space-y-6">
        <section>
          <Heading title="This round" size="sm" lead={`${paidCount} of ${c.size} paid`} />
          <Segments className="mt-3" value={paidCount} max={c.size} />
          <div className="mt-2"><Roster c={c} /></div>
        </section>
        <LocalPanel />
        <p className="text-[14px] leading-relaxed text-ink-2">Miss the deadline and your bond covers your share, and the chip moves you behind every seat with a clean record.</p>
        <Arrow href={`/circle/${c.id}/penalty`}>How penalties work</Arrow>
      </div>
    </div>
  );
}
