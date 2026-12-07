"use client";
import { useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { ONBOARDED_KEY } from "@/lib/alajo/onboarding";
import { useCircles, useChainNow, useTokenBalance } from "@/lib/alajo/hooks";
import { useWallet } from "@/lib/alajo/wallet";
import { fmtDuration, fmtToken } from "@/lib/alajo/format";
import { DEPLOYMENT, WALLET_CTA } from "@/lib/alajo/network";
import type { CircleView } from "@/lib/alajo/client";
import { CircleRing, ringSeats } from "@/components/art/CircleRing";
import { CircleRows, OpenSeatCard } from "@/components/circles/CircleRows";
import { QuickGrid } from "@/components/home/QuickGrid";
import { featureCtx } from "@/lib/features";
import { Arrow, Button, ButtonLink, DataNote, Empty, ErrorLine, Heading, Skeleton } from "@/components/ui/kit";

/** The circle that needs the user next: a payment due first, then the soonest payout. */
function focusCircle(mine: CircleView[]): CircleView | null {
  const running = mine.filter((c) => c.phase === "running");
  return running.find((c) => c.me && !c.me.paidThisRound)
    ?? running.slice().sort((a, b) => (a.me?.roundsUntilMine ?? 99) - (b.me?.roundsUntilMine ?? 99))[0]
    ?? null;
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default function Home() {
  const { wallet, connect, connecting } = useWallet();
  const { data, loading, error } = useCircles();
  const bal = useTokenBalance();
  const now = useChainNow();
  const mine = useMemo(() => (data ?? []).filter((c) => c.me), [data]);
  const open = useMemo(() => (data ?? []).filter((c) => c.phase === "open" && !c.me), [data]);
  const focus = focusCircle(mine);
  const router = useRouter();
  useEffect(() => {
    if (!wallet && !window.localStorage.getItem(ONBOARDED_KEY)) router.replace("/onboarding");
  }, [wallet, router]);

  const ctx = useMemo(() => featureCtx(data), [data]);

  if (!wallet) {
    return (
      <div>
      <QuickGrid ctx={ctx} />
      <Empty className="mt-8"
        art={<div className="w-[132px]"><CircleRing size={132} labels={false} seats={Array.from({ length: 8 }, (_, i) => ({ state: i < 3 ? "collected" : i === 3 ? "next" : "plain" }))} /></div>}
        title="Your circles live here"
        body="Use a wallet to see your seats, what you owe this round and when the pot comes to you."
        action={<Button onClick={connect} disabled={connecting}>{connecting ? "Connecting" : WALLET_CTA}</Button>}
      />
      </div>
    );
  }

  const owed = mine.filter((c) => c.phase === "running" && c.me && !c.me.paidThisRound).reduce((a, c) => a + c.contribution, 0n);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <div>
          <p className="text-[15px] font-semibold text-ink-2">{greeting()}</p>
          <h1 className="wide mt-1 text-[34px] text-ink sm:text-[44px]">
            {mine.length ? `${mine.length} circle${mine.length === 1 ? "" : "s"}, ${owed > 0n ? `${fmtToken(owed, 6, 0)} USDT0 due` : "all paid up"}` : "Let us find you a circle"}
          </h1>
        </div>
        <div className="hidden text-right sm:block">
          <div className="text-[13px] text-ink-3">Wallet balance</div>
          <div className="num text-[18px] font-bold text-ink">{bal.data != null ? `${fmtToken(bal.data)} USDT0` : "…"}</div>
        </div>
      </div>
      <ErrorLine message={error} className="mt-5" />

      <div className="mt-6"><QuickGrid ctx={ctx} /></div>

      <div className="mt-6">
        {loading && !data ? (
          <div className="slab-orange h-[300px] p-7"><Skeleton className="h-5 w-40" /><Skeleton className="mt-5 h-16 w-56" /></div>
        ) : focus ? (
          <Focus c={focus} now={now} />
        ) : (
          <Empty title="No circle yet" body="Take an open seat in a circle, or start one with people you trust to pay." action={<ButtonLink href="/circles">Find a circle</ButtonLink>} />
        )}
      </div>

      {mine.length > 0 && (
        <section className="mt-12">
          <Heading title="Your circles" action={<Arrow href="/circles">All circles</Arrow>} />
          <div className="mt-4"><CircleRows list={mine} /></div>
        </section>
      )}

      {open.length > 0 && (
        <section className="mt-12">
          <Heading title="Seats open now" lead="Seat order is payout order. Take a seat early and you collect early." />
          <div className="tiles mt-5">{open.slice(0, 3).map((c) => <OpenSeatCard key={c.id.toString()} c={c} />)}</div>
        </section>
      )}
      <DataNote className="mt-10" />
    </div>
  );
}

/** The one thing to do now, on the orange slab: what you owe, when it closes, when the pot is yours. */
function Focus({ c, now }: { c: CircleView; now: number | null }) {
  const me = c.me!;
  const left = now && c.roundDue ? c.roundDue - now : null;
  const turn = me.roundsUntilMine;
  const owes = !me.paidThisRound;
  const pot = c.fullPot - (c.fullPot * BigInt(DEPLOYMENT?.feeBps ?? 0)) / 10_000n;
  return (
    <section className="slab-orange overflow-hidden">
      <div className="grid gap-8 p-6 sm:p-9 lg:grid-cols-[1fr_auto] lg:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] font-semibold text-ink-2">
            <span className="font-bold text-ink">{c.name}</span>
            <span>Round {c.round + 1} of {c.size}</span>
          </div>
          <p className="mt-6 text-[15px] font-semibold text-ink-2">{turn === 0 ? "The pot that comes to you this round" : turn == null ? "You have collected your pot" : "Your pot"}</p>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-3">
            <span className="wide-num text-[64px] text-ink sm:text-[96px]">{fmtToken(pot)}</span>
            <span className="text-[16px] font-bold text-ink-2">USDT0</span>
          </div>
          <p className="mt-3 max-w-[46ch] text-[15.5px] leading-relaxed text-ink-2">
            {turn == null ? "Keep paying each round until every seat has had its turn. Your bond comes back at the end."
              : turn === 0 ? "You are next in line. When every seat has paid, the chip sends this to your wallet in the same transaction."
              : `It comes to you in ${turn} round${turn === 1 ? "" : "s"}, if every seat pays on time.`}
          </p>
          <div className="mt-7 grid max-w-[520px] grid-cols-2 border-t border-line pt-5">
            <div>
              <div className="text-[13px] text-ink-3">{owes ? "You owe this round" : "This round"}</div>
              <div className="num mt-1 text-[18px] font-bold text-ink">{owes ? `${fmtToken(c.contribution, 6, 0)} USDT0` : "Paid"}</div>
            </div>
            <div>
              <div className="text-[13px] text-ink-3">Round closes</div>
              <div className="num mt-1 text-[18px] font-bold text-ink">{left == null ? "…" : left > 0 ? `in ${fmtDuration(left)}` : "now"}</div>
            </div>
          </div>
          <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
            {owes && <ButtonLink href={`/circle/${c.id}/contribute`} tone="orange">Pay {fmtToken(c.contribution, 6, 0)} USDT0</ButtonLink>}
            <ButtonLink href={`/circle/${c.id}`} tone="line">Open circle</ButtonLink>
          </div>
        </div>
        <div className="mx-auto w-[220px] sm:w-[260px]">
          <CircleRing seats={ringSeats(c)} size={260} center={`${c.seats.filter((s) => s.paidThisRound).length}/${c.size}`} caption="paid this round" />
        </div>
      </div>
    </section>
  );
}
