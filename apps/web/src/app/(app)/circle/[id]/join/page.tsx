"use client";
import { useCallback, useState } from "react";
import { useCircleCtx } from "@/components/circle/CircleContext";
import { TxNote } from "@/components/circle/TxNote";
import { Need } from "@/components/circle/Need";
import { CircleRing } from "@/components/art/CircleRing";
import { Button, ButtonLink, DataNote, Heading, Item, SeatToken, Tag, cx } from "@/components/ui/kit";
import { useTokenBalance, useTx } from "@/lib/alajo/hooks";
import { useWallet } from "@/lib/alajo/wallet";
import { joinCircle } from "@/lib/alajo/client";
import { fmtPeriod, fmtToken, ordinal, shortAddr } from "@/lib/alajo/format";
import { faucet } from "@/lib/alajo/local";
import { DEPLOYMENT, IS_LOCAL, WALLET_CTA } from "@/lib/alajo/network";
import { roundsCovered, walkAwayExposure } from "@/lib/alajo/bonds";
import { BackerInvite } from "@/components/circle/BackerInvite";

export default function Join() {
  const { circle: c, refresh } = useCircleCtx();
  const { wallet, connect } = useWallet();
  const bal = useTokenBalance();
  const [agree, setAgree] = useState(false);
  const join = useCallback(async () => { if (!wallet || !c) throw new Error("no wallet"); return joinCircle(wallet, c.id, c.bond); }, [wallet, c]);
  const tx = useTx(join);

  if (!c) return <div className="card h-[360px]" />;
  if (c.me) return <Need title={`You hold seat ${c.me.seat + 1}`} body="Your seat and your place in the payout order are locked." action={<ButtonLink href={`/circle/${c.id}`}>Open circle</ButtonLink>} />;
  if (c.phase !== "open") return <Need title="This circle is full" body="Every seat is taken and rounds have started." action={<ButtonLink href="/circles">Find another circle</ButtonLink>} />;
  if (!wallet) return <Need title="Use a wallet to join" body="Your seat, your payments and your pot all go through one wallet." action={<Button onClick={connect}>{WALLET_CTA}</Button>} />;

  const seat = c.joined;
  const total = c.contribution * BigInt(c.size);
  const fee = (total * BigInt(DEPLOYMENT?.feeBps ?? 0)) / 10_000n;
  const low = bal.data != null && bal.data < c.bond;
  const exposure = walkAwayExposure(c.size, c.contribution, c.bond);
  const cover = { full: exposure === 0n, rounds: roundsCovered(c.contribution, c.bond), exposure };
  const ring = Array.from({ length: c.size }, (_, i) => ({ state: i < seat ? "collected" as const : i === seat ? "next" as const : "open" as const }));

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-14">
      <section className="flex flex-col items-center lg:items-start">
        <div className="w-full max-w-[340px]"><CircleRing seats={ring} size={340} center={`Seat ${seat + 1}`} caption="is yours to take" /></div>
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[12.5px] text-ink-2">
          <span className="inline-flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded-[3px] bg-ink" />Taken</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded-[3px] bg-orange" />Your seat</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded-[3px] border-[1.5px] border-dashed border-line-2" />Still open</span>
        </div>
        <div className="mt-8 w-full">
          <Heading title="Who is already in" size="sm" />
          <ul className="mt-2 divide-y divide-line">
            {c.seats.slice(0, c.joined).map((s) => (
              <li key={s.seat} className="flex items-center gap-3 py-2.5">
                <SeatToken seat={s.seat} state="collected" size={32} />
                <span className="mono text-ink-2">{shortAddr(s.member)}</span>
                {s.member.toLowerCase() === c.creator.toLowerCase() && <Tag>Started it</Tag>}
              </li>
            ))}
            {Array.from({ length: c.size - c.joined }, (_, i) => (
              <li key={`o${i}`} className="flex items-center gap-3 py-2.5">
                <SeatToken seat={c.joined + i} state={i === 0 ? "next" : "open"} size={32} />
                <span className={cx("text-[14px] font-bold", i === 0 ? "text-ink" : "text-ink-3")}>{i === 0 ? "Your seat" : "Open"}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="card self-start overflow-hidden">
        <div className="p-6 sm:p-8">
          <p className="text-[15px] font-semibold text-ink-2">Take seat {seat + 1} of {c.size} and you collect in</p>
          <h2 className="wide mt-2 text-[52px] text-ink sm:text-[72px]">Round {seat + 1}</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-2">Seat order is payout order. Seat {seat + 1} locks you in {ordinal(seat + 1)}, as long as you pay every round on time.</p>
          <div className="mt-6 divide-y divide-line border-y border-line">
            <Item label="Lock now as your bond" value={`${fmtToken(c.bond)} USDT0`} hint="Comes back at the end, less any missed shares" />
            <Item label="Bond cover" value={cover.full ? "Full" : `${cover.rounds} of ${c.size - 1} rounds`} tone={cover.full ? "paid" : "missed"}
              hint={cover.full ? "Every seat that pays every round collects a whole pot" : `If the first collector stops paying, the rest are short up to ${fmtToken(cover.exposure)} USDT0`} />
            <Item label="Pay each round" value={`${fmtToken(c.contribution)} USDT0`} hint={`${c.size} rounds, ${fmtPeriod(c.period)}`} />
            <Item label="Your pot" value={`${fmtToken(total - fee)} USDT0`} hint={`${c.size} × ${fmtToken(c.contribution, 6, 0)} less the ${(DEPLOYMENT?.feeBps ?? 0) / 100}% fee`} strong />
            <Item label="Your balance" value={bal.data != null ? `${fmtToken(bal.data)} USDT0` : "…"} />
          </div>
        </div>
        <div className="border-t border-line bg-sand p-6 sm:p-8">
          <label className="flex cursor-pointer items-start gap-3 text-[14.5px] leading-relaxed text-ink">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-[var(--orange)]" />
            <span>I will pay {fmtToken(c.contribution, 6, 0)} USDT0 every round. If I miss one, that share comes out of my bond and the chip moves me to the back of the line.</span>
          </label>
          {low && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-missed/30 bg-missed/8 p-3.5">
              <span className="text-[14px] font-semibold text-missed">Not enough USDT0 for the bond.</span>
              {IS_LOCAL && <Button size="sm" tone="line" onClick={async () => { await faucet(); await bal.refresh(); }}>Get test USDT0</Button>}
            </div>
          )}
          <Button full className="mt-5" disabled={!agree || low || tx.status === "pending" || tx.status === "done"} onClick={async () => { const r = await tx.run(); if (r) await refresh(); }}>
            {tx.status === "pending" ? "Joining" : tx.status === "done" ? "Seat taken" : `Lock ${fmtToken(c.bond, 6, 0)} USDT0 and take seat ${seat + 1}`}
          </Button>
          <div className="mt-3"><TxNote tx={tx} /></div>
          <DataNote className="mt-4" />
        </div>
        <BackerInvite circleId={c.id} bond={c.bond} seat={seat} />
      </section>
    </div>
  );
}
