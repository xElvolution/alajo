"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { AlajoLogo } from "@/components/brand/Logo";
import { CircleRing } from "@/components/art/CircleRing";
import { ChipPackage } from "@/components/art/ChipPackage";
import { Button, DataNote, Item, cx } from "@/components/ui/kit";
import { NetworkBadge } from "@/components/shell/NetworkBadge";
import { useWallet } from "@/lib/alajo/wallet";
import { useCircles, useTokenBalance } from "@/lib/alajo/hooks";
import { fmtPeriod, fmtToken, shortAddr } from "@/lib/alajo/format";
import { faucet } from "@/lib/alajo/local";
import { IS_LOCAL } from "@/lib/alajo/network";
import { ONBOARDED_KEY } from "@/lib/alajo/onboarding";

const STEPS = ["The idea", "The chip", "Your wallet", "Your circle"];

export default function Onboarding() {
  const [step, setStep] = useState(0);
  const router = useRouter();
  const finish = (href: string) => { window.localStorage.setItem(ONBOARDED_KEY, "1"); router.push(href); };
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-paper">
      <header className="mx-auto flex w-full max-w-[1200px] items-center justify-between gap-3 px-5 pt-5 sm:px-8">
        <Link href="/" aria-label="Alajo home"><AlajoLogo size={26} /></Link>
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline-flex"><NetworkBadge /></span>
          <button onClick={() => finish("/app")} className="act act-line act-sm">Skip</button>
        </div>
      </header>
      <nav aria-label={`Step ${step + 1} of ${STEPS.length}`} className="mx-auto mt-8 w-full max-w-[1200px] px-5 sm:px-8">
        <ol className="grid grid-cols-4 gap-2">
          {STEPS.map((s, i) => (
            <li key={s}>
              <button onClick={() => setStep(i)} className="block w-full text-left">
                <span className={cx("block h-[3px] rounded-[2px] transition-colors duration-500", i <= step ? "bg-orange" : "bg-line-2")} />
                <span className={cx("mt-2 hidden text-[13px] font-semibold sm:block", i === step ? "text-ink" : "text-ink-3")}>{i + 1}. {s}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <main className="mx-auto grid w-full max-w-[1200px] flex-1 gap-10 px-5 pb-14 pt-8 sm:px-8 lg:grid-cols-[1fr_1fr] lg:items-center lg:pt-10">
        <div className="order-2 lg:order-1">
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35, ease: [0.25, 1, 0.3, 1] }}>
              {step === 0 && <Intro />}
              {step === 1 && <Rules />}
              {step === 2 && <WalletStep />}
              {step === 3 && <Pick finish={finish} />}
            </motion.div>
          </AnimatePresence>
          <div className="mt-8 flex gap-2">
            {step > 0 && <Button tone="line" onClick={() => setStep(step - 1)}>Back</Button>}
            {step < STEPS.length - 1 && <Button onClick={() => setStep(step + 1)} className="min-w-[160px]">Continue</Button>}
          </div>
        </div>
        <div className="order-1 flex justify-center lg:order-2">
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} className="w-full max-w-[260px] sm:max-w-[400px]">
              {step === 0 && <CircleRing size={400} seats={Array.from({ length: 8 }, (_, i) => ({ state: i < 3 ? "collected" as const : i === 3 ? "next" as const : "plain" as const }))} center="One pot" caption="a round, for one seat" />}
              {step === 1 && <ChipPackage />}
              {step === 2 && <CircleRing size={400} seats={Array.from({ length: 8 }, (_, i) => ({ state: "plain" as const, paid: i < 5, me: i === 4 }))} center="You" caption="pay from your own wallet" />}
              {step === 3 && <CircleRing size={400} seats={Array.from({ length: 8 }, (_, i) => ({ state: i < 5 ? "plain" as const : i === 5 ? "next" as const : "open" as const }))} center="Seat 6" caption="could be yours" />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

function H({ title, body }: { title: string; body: string }) {
  return (
    <div>
      <h1 className="wide text-[40px] leading-[1] text-ink sm:text-[60px]">{title}</h1>
      <p className="mt-5 max-w-[50ch] text-[16.5px] leading-relaxed text-ink-2">{body}</p>
    </div>
  );
}

function Intro() {
  return <H title="Ajo, without the collector" body="A group pays the same amount every round, and each round one person takes the whole pot. Alajo keeps that, and removes the one weak point: the person who holds everyone's money." />;
}

function Rules() {
  return (
    <div>
      <H title="The rules are a chip" body="Who collects, who has paid and who missed are decided by a circuit taped out on X Layer. Nobody can edit it, including us." />
      <div className="mt-6 max-w-[520px] divide-y divide-line border-y border-line">
        <Item label="Payout order" value="Seat order, locked when you join" />
        <Item label="Missed a round" value="Bond covers it, you move back" />
        <Item label="The pot" value="Sent in the closing transaction" />
      </div>
    </div>
  );
}

function WalletStep() {
  const { wallet, connect, connecting, error } = useWallet();
  const bal = useTokenBalance();
  const [busy, setBusy] = useState(false);
  return (
    <div>
      <H title="Your wallet" body={IS_LOCAL ? "This build runs on a local copy of X Layer mainnet. You get a test wallet with test USDT0, so you can walk the whole loop for real." : "Connect OKX Wallet or any wallet on X Layer. You pay in USDT0."} />
      <div className="card mt-6 max-w-[520px] p-5">
        {wallet ? (
          <>
            <div className="divide-y divide-line">
              <Item label="Wallet" value={<span className="mono">{shortAddr(wallet.address)}</span>} />
              <Item label="USDT0" value={bal.data != null ? fmtToken(bal.data) : "…"} strong />
            </div>
            {IS_LOCAL && (
              <Button tone="line" size="sm" className="mt-4" disabled={busy} onClick={async () => { setBusy(true); try { await faucet(); await bal.refresh(); } finally { setBusy(false); } }}>
                {busy ? "Sending" : "Add 200 test USDT0"}
              </Button>
            )}
          </>
        ) : (
          <Button full onClick={connect} disabled={connecting}>{connecting ? "Connecting" : IS_LOCAL ? "Use test wallet" : "Connect wallet"}</Button>
        )}
        {error && <p className="mt-3 text-[14px] font-semibold text-missed">{error}</p>}
      </div>
      <DataNote className="mt-4" />
    </div>
  );
}

function Pick({ finish }: { finish: (href: string) => void }) {
  const { data } = useCircles();
  const open = useMemo(() => (data ?? []).find((c) => c.phase === "open" && !c.me), [data]);
  const mine = useMemo(() => (data ?? []).find((c) => c.me && c.phase === "running"), [data]);
  const row = "flex w-full items-center justify-between gap-4 border-b border-line py-4 text-left transition-colors hover:bg-sand/60";
  return (
    <div>
      <H title="Pick your circle" body="Take an open seat, or start your own and share the link with the people you save with." />
      <div className="mt-6 max-w-[520px] border-t border-line">
        {open && (
          <button onClick={() => finish(`/circle/${open.id}/join`)} className={row}>
            <span className="min-w-0">
              <span className="block text-[16px] font-bold text-ink">Join {open.name}</span>
              <span className="mt-0.5 block text-[14px] text-ink-2">{fmtToken(open.contribution, 6, 0)} USDT0 {fmtPeriod(open.period)} · seat {open.joined + 1} of {open.size} is free</span>
            </span>
            <span aria-hidden className="text-[20px] font-bold text-ember">→</span>
          </button>
        )}
        {mine && (
          <button onClick={() => finish(`/circle/${mine.id}`)} className={row}>
            <span className="min-w-0">
              <span className="block text-[16px] font-bold text-ink">Open {mine.name}</span>
              <span className="mt-0.5 block text-[14px] text-ink-2">You already hold seat {mine.me!.seat + 1}</span>
            </span>
            <span aria-hidden className="text-[20px] font-bold text-ember">→</span>
          </button>
        )}
        <button onClick={() => finish("/circles")} className={row}>
          <span className="block text-[16px] font-bold text-ink">Start a circle</span>
          <span aria-hidden className="text-[20px] font-bold text-ember">→</span>
        </button>
      </div>
      <button onClick={() => finish("/app")} className="mt-5 text-[14px] font-bold text-ink-2 underline decoration-line-2 underline-offset-4 hover:text-ink">Go to home</button>
    </div>
  );
}
