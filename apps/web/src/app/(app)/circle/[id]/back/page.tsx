"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { getAddress, isAddress, type Address } from "viem";
import { useCircleCtx } from "@/components/circle/CircleContext";
import { TxNote } from "@/components/circle/TxNote";
import { Need } from "@/components/circle/Need";
import { Button, ButtonLink, DataNote, Item, Meter, SeatToken, Tag } from "@/components/ui/kit";
import { useActivity, useTokenBalance, useTx } from "@/lib/alajo/hooks";
import { useWallet } from "@/lib/alajo/wallet";
import { backerNamed, contributeFor, joinFor, withdrawBond, type CircleView, type SeatView } from "@/lib/alajo/client";
import { fmtPeriod, fmtToken, shortAddr } from "@/lib/alajo/format";
import { faucet } from "@/lib/alajo/local";
import { IS_LOCAL, WALLET_CTA } from "@/lib/alajo/network";
import { roundsCovered } from "@/lib/alajo/bonds";

/** Family seats, backer side: post a member's bond from the link they sent, then follow and support the seat. */
export default function BackPage() {
  return <Suspense fallback={<div className="card h-[360px]" />}><Back /></Suspense>;
}

function Back() {
  const { circle: c } = useCircleCtx();
  const { wallet, connect } = useWallet();
  const q = useSearchParams().get("member");
  const member = q && isAddress(q) ? getAddress(q) : null;

  if (!c) return <div className="card h-[360px]" />;
  if (!wallet) return <Need title="Use a wallet to back a seat" body="The bond comes from your wallet, and what is left comes back to it." action={<Button onClick={connect}>{WALLET_CTA}</Button>} />;

  const mine = c.seats.filter((s) => s.backedByMe);
  const seat = member ? mine.find((s) => s.member.toLowerCase() === member.toLowerCase()) : mine[0];
  if (seat) return <Backing c={c} s={seat} />;
  if (c.phase === "open" && member) return <Offer c={c} member={member} />;
  if (c.phase === "open") return <Need title="Open the link from the member" body="A member names your wallet as their backer, then sends you a link to this page with their address in it." action={<ButtonLink href={`/circle/${c.id}`} tone="line">Open circle</ButtonLink>} />;
  return <Need title="You do not back a seat here" body="This wallet did not post a bond in this circle." action={<ButtonLink href={`/circle/${c.id}`} tone="line">Open circle</ButtonLink>} />;
}

function Offer({ c, member }: { c: CircleView; member: Address }) {
  const { wallet } = useWallet();
  const { refresh } = useCircleCtx();
  const bal = useTokenBalance();
  const [named, setNamed] = useState<Address | null | undefined>(undefined);
  const [agree, setAgree] = useState(false);
  useEffect(() => { backerNamed(c.id, member).then(setNamed).catch(() => setNamed(null)); }, [c.id, member]);
  const post = useCallback(async () => { if (!wallet) throw new Error("no wallet"); return joinFor(wallet, c.id, member, c.bond); }, [wallet, c.id, member, c.bond]);
  const tx = useTx(post);

  if (named === undefined) return <div className="card h-[360px]" />;
  if (!wallet || !named || named.toLowerCase() !== wallet.address.toLowerCase()) {
    return <Need title="Not named as backer yet" body={`${shortAddr(member)} has not named this wallet (${wallet ? shortAddr(wallet.address) : ""}) as their backer. Send them your address so they can.`} action={<ButtonLink href={`/circle/${c.id}`} tone="line">Open circle</ButtonLink>} />;
  }
  const seat = c.joined;
  const low = bal.data != null && bal.data < c.bond;
  return (
    <div className="mx-auto grid max-w-[1040px] gap-8 lg:grid-cols-[1fr_1fr] lg:gap-12">
      <section>
        <Tag tone="orange">Family seat</Tag>
        <h2 className="wide mt-4 text-[40px] leading-[1.02] text-ink sm:text-[56px]">Back seat {seat + 1} for {shortAddr(member)}</h2>
        <p className="mt-4 max-w-[46ch] text-[15.5px] leading-relaxed text-ink-2">
          You post the bond. They hold the seat, pay each round and collect the pot. If they miss a round, the chip takes that share from your bond so the rest of the circle is still paid. After the last payout, what is left of the bond comes back to you.
        </p>
        <ul className="mt-6 space-y-2.5 text-[14.5px] text-ink">
          <li className="flex gap-2.5"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-orange" />You can pay a round for them from your wallet at any time.</li>
          <li className="flex gap-2.5"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-orange" />You never hold the seat or the pot, and nobody can move your bond except the chip&apos;s slash.</li>
          <li className="flex gap-2.5"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-orange" />The most you can lose is the bond itself.</li>
        </ul>
      </section>
      <section className="card self-start overflow-hidden">
        <div className="p-6 sm:p-8">
          <div className="divide-y divide-line border-y border-line">
            <Item label="You post now" value={`${fmtToken(c.bond)} USDT0`} hint={`Covers ${roundsCovered(c.contribution, c.bond)} missed ${roundsCovered(c.contribution, c.bond) === 1 ? "round" : "rounds"} of ${fmtToken(c.contribution, 6, 0)} USDT0`} strong />
            <Item label="They pay each round" value={`${fmtToken(c.contribution)} USDT0`} hint={`${c.size} rounds, ${fmtPeriod(c.period)}`} />
            <Item label="Seat" value={`${seat + 1} of ${c.size}`} hint="Seat order is payout order" />
            <Item label="Your balance" value={bal.data != null ? `${fmtToken(bal.data)} USDT0` : "…"} />
          </div>
        </div>
        <div className="border-t border-line bg-sand p-6 sm:p-8">
          <label className="flex cursor-pointer items-start gap-3 text-[14.5px] leading-relaxed text-ink">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-[var(--orange)]" />
            <span>I understand missed rounds are paid from this bond, and I get back what is left after the last payout.</span>
          </label>
          {low && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-missed/30 bg-missed/8 p-3.5">
              <span className="text-[14px] font-semibold text-missed">Not enough USDT0 for the bond.</span>
              {IS_LOCAL && <Button size="sm" tone="line" onClick={async () => { await faucet(); await bal.refresh(); }}>Get test USDT0</Button>}
            </div>
          )}
          <Button full className="mt-5" disabled={!agree || low || tx.status === "pending" || tx.status === "done"} onClick={async () => { const r = await tx.run(); if (r) await refresh(); }}>
            {tx.status === "pending" ? "Posting bond" : tx.status === "done" ? "Seat backed" : `Post ${fmtToken(c.bond, 6, 0)} USDT0 and back seat ${seat + 1}`}
          </Button>
          <div className="mt-3"><TxNote tx={tx} /></div>
          <DataNote className="mt-4" />
        </div>
      </section>
    </div>
  );
}

function Backing({ c, s }: { c: CircleView; s: SeatView }) {
  const { wallet } = useWallet();
  const { refresh } = useCircleCtx();
  const pay = useCallback(async () => { if (!wallet) throw new Error("no wallet"); return contributeFor(wallet, c.id, s.member, c.contribution); }, [wallet, c.id, s.member, c.contribution]);
  const take = useCallback(async () => { if (!wallet) throw new Error("no wallet"); return withdrawBond(wallet, c.id, s.seat); }, [wallet, c.id, s.seat]);
  const payTx = useTx(pay);
  const takeTx = useTx(take);
  const act = useActivity(c.id);
  const taken = (act.data ?? []).reduce((t, a) => (a.kind === "slashed" && a.seat === s.seat ? t + a.amount : t), 0n);
  const state = s.collected ? "collected" : s.deferred ? "missed" : "plain";

  return (
    <div className="mx-auto grid max-w-[1040px] gap-8 lg:grid-cols-[1fr_1fr] lg:gap-12">
      <section>
        <Tag tone="orange">You back this seat</Tag>
        <div className="mt-5 flex items-center gap-4">
          <SeatToken seat={s.seat} state={state} size={56} />
          <div>
            <p className="text-[15px] font-semibold text-ink-2">Seat {s.seat + 1} · held by</p>
            <p className="mono text-[17px] font-bold text-ink">{shortAddr(s.member)}</p>
          </div>
        </div>
        <p className="mt-6 text-[15px] font-semibold text-ink-2">{c.phase === "finished" ? (s.bondWithdrawn ? "Bond returned" : "Comes back to you") : "Your bond left"}</p>
        <p className="wide-num mt-1 text-[56px] text-ink sm:text-[72px]">{fmtToken(s.bondWithdrawn ? 0n : s.bondLeft)}<span className="ml-2 text-[18px] font-bold text-ink-3">USDT0</span></p>
        <Meter className="mt-3 max-w-[360px]" value={Number(s.bondLeft)} max={Number(c.bond) || 1} tone={s.missed > 0 ? "missed" : "ink"} />
        <p className="mt-4 max-w-[46ch] text-[15px] leading-relaxed text-ink-2">
          {s.missed > 0
            ? `They missed ${s.missed} ${s.missed === 1 ? "round" : "rounds"}. ${fmtToken(taken)} USDT0 was taken from your bond so the circle was still paid.`
            : "They have paid every round so far. Nothing has been taken from your bond."}
        </p>
      </section>
      <section className="card self-start overflow-hidden">
        <div className="p-6 sm:p-8">
          <div className="divide-y divide-line border-y border-line">
            <Item label="Status" value={s.collected ? "Has collected" : s.deferred ? "Moved back after a miss" : "Waiting for their turn"} tone={s.deferred && !s.collected ? "missed" : undefined} />
            <Item label="This round" value={c.phase !== "running" ? "No round running" : s.paidThisRound ? "Paid" : "Not paid yet"} tone={c.phase === "running" ? (s.paidThisRound ? "paid" : "missed") : undefined} />
            <Item label="Pot collected" value={`${fmtToken(s.received)} USDT0`} />
            <Item label="Still at risk" value={`${fmtToken(c.phase === "finished" ? 0n : s.bondLeft)} USDT0`} hint={c.phase === "finished" ? "Nothing, the circle is complete" : "The most you can lose from here is what is left of the bond"} />
          </div>
        </div>
        <div className="border-t border-line bg-sand p-6 sm:p-8">
          {c.phase === "running" && !s.paidThisRound && (
            <>
              <p className="text-[14.5px] leading-relaxed text-ink">Pay round {c.round + 1} for them from your wallet. The chip counts it exactly as if they paid.</p>
              <Button full className="mt-4" disabled={payTx.status === "pending"} onClick={async () => { const r = await payTx.run(); if (r) await refresh(); }}>
                {payTx.status === "pending" ? "Paying" : `Pay ${fmtToken(c.contribution, 6, 0)} USDT0 for them`}
              </Button>
              <div className="mt-3"><TxNote tx={payTx} /></div>
            </>
          )}
          {c.phase === "running" && s.paidThisRound && <p className="text-[14.5px] text-ink-2">Round {c.round + 1} is paid for this seat.</p>}
          {c.phase === "finished" && (
            <>
              <Button full disabled={takeTx.status === "pending" || s.bondWithdrawn || s.bondLeft === 0n} onClick={async () => { const r = await takeTx.run(); if (r) await refresh(); }}>
                {s.bondWithdrawn ? "Bond returned" : takeTx.status === "pending" ? "Withdrawing" : `Take back ${fmtToken(s.bondLeft)} USDT0`}
              </Button>
              <div className="mt-3"><TxNote tx={takeTx} /></div>
            </>
          )}
          <ButtonLink href={`/circle/${c.id}`} tone="line" full className="mt-4">Open circle</ButtonLink>
        </div>
      </section>
    </div>
  );
}
