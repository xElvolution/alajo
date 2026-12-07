"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { AlajoLogo } from "@/components/brand/Logo";
import { CircleRing } from "@/components/art/CircleRing";
import { ChipDiagram } from "@/components/art/ChipDiagram";
import { Button, DataNote, Item, cx } from "@/components/ui/kit";
import { NetworkBadge } from "@/components/shell/NetworkBadge";
import { useWallet } from "@/lib/alajo/wallet";
import { useCircles, useTokenBalance } from "@/lib/alajo/hooks";
import { fmtPeriod, fmtToken, shortAddr } from "@/lib/alajo/format";
import { faucet } from "@/lib/alajo/local";
import { IS_LOCAL } from "@/lib/alajo/network";
import { ONBOARDED_KEY } from "@/lib/alajo/onboarding";

const STEPS = ["The idea", "The chip", "Your wallet", "Your circle"];

const EASE = [0.25, 1, 0.3, 1] as const;
const slide = {
  enter: (d: number) => ({ opacity: 0, x: d * 28 }),
  center: { opacity: 1, x: 0 },
  exit: (d: number) => ({ opacity: 0, x: d * -20 }),
};
const stagger = { center: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } } };
const rise = { enter: { opacity: 0, y: 10 }, center: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE } }, exit: { opacity: 0 } };

export default function Onboarding() {
  const [[step, dir], setNav] = useState<[number, number]>([0, 1]);
  const go = (n: number) => setNav([Math.max(0, Math.min(STEPS.length - 1, n)), n > step ? 1 : -1]);
  const router = useRouter();
  const finish = (href: string) => { window.localStorage.setItem(ONBOARDED_KEY, "1"); router.push(href); };
  const last = step === STEPS.length - 1;
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-paper">
      <header className="mx-auto flex w-full max-w-[1200px] shrink-0 items-center justify-between gap-3 px-5 pt-[max(1rem,env(safe-area-inset-top))] sm:px-8 sm:pt-5">
        <Link href="/app" aria-label="Alajo home"><AlajoLogo size={26} /></Link>
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline-flex"><NetworkBadge /></span>
          <button onClick={() => finish("/app")} className="act act-line act-sm">Skip</button>
        </div>
      </header>
      <nav aria-label={`Step ${step + 1} of ${STEPS.length}`} className="mx-auto mt-5 w-full max-w-[1200px] shrink-0 px-5 sm:mt-8 sm:px-8">
        <ol className="grid grid-cols-4 gap-2">
          {STEPS.map((s, i) => (
            <li key={s}>
              <button onClick={() => go(i)} aria-current={i === step ? "step" : undefined} aria-label={`Step ${i + 1}: ${s}`} className="block w-full py-1 text-left">
                <span className="block h-[3px] overflow-hidden rounded-[2px] bg-line-2">
                  <motion.span className="block h-full bg-orange" initial={false} animate={{ width: i <= step ? "100%" : "0%" }} transition={{ duration: 0.45, ease: EASE }} />
                </span>
                <span className={cx("mt-2 hidden text-[13px] font-semibold sm:block", i === step ? "text-ink" : "text-ink-3")}>{i + 1}. {s}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto grid w-full max-w-[1200px] grid-cols-[minmax(0,1fr)] gap-5 px-5 pb-8 pt-4 sm:gap-10 sm:px-8 sm:pt-8 lg:min-h-full lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:pt-6">
          <div className="order-2 lg:order-1">
            <AnimatePresence mode="wait" custom={dir} initial={false}>
              <motion.div key={step} custom={dir} variants={slide} initial="enter" animate="center" exit="exit" transition={{ duration: 0.35, ease: EASE }}>
                <motion.div variants={stagger} initial="enter" animate="center">
                  {step === 0 && <Intro />}
                  {step === 1 && <Rules />}
                  {step === 2 && <WalletStep />}
                  {step === 3 && <Pick finish={finish} />}
                </motion.div>
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="order-1 flex min-w-0 justify-center lg:order-2">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={step} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.4, ease: EASE }}
                className={cx("fit-art flex w-full justify-center lg:h-auto lg:max-w-[440px]", step === 1 ? "h-[clamp(150px,30dvh,300px)]" : "h-[clamp(130px,26dvh,280px)]")}>
                {step === 0 && <CircleRing size={400} seats={Array.from({ length: 8 }, (_, i) => ({ state: i < 3 ? "collected" as const : i === 3 ? "next" as const : "plain" as const }))} center="One pot" caption="a round, for one seat" />}
                {step === 1 && <ChipDiagram caption={false} />}
                {step === 2 && <CircleRing size={400} seats={Array.from({ length: 8 }, (_, i) => ({ state: "plain" as const, paid: i < 5, me: i === 4 }))} center="You" caption="pay from your own wallet" />}
                {step === 3 && <CircleRing size={400} seats={Array.from({ length: 8 }, (_, i) => ({ state: i < 5 ? "plain" as const : i === 5 ? "next" as const : "open" as const }))} center="Seat 6" caption="could be yours" />}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </main>
      <footer className="shrink-0 border-t border-line bg-paper">
        <div className="mx-auto flex w-full max-w-[1200px] items-center gap-2 px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-8 sm:py-4 lg:justify-start">
          {step > 0 && <Button tone="line" onClick={() => go(step - 1)}>Back</Button>}
          {!last && <Button onClick={() => go(step + 1)} className="flex-1 sm:min-w-[180px] sm:flex-none">Continue</Button>}
          {last && <Button tone="ink" onClick={() => finish("/app")} className="flex-1 sm:min-w-[180px] sm:flex-none">Go to home</Button>}
          <span className="ml-auto hidden text-[13px] font-semibold text-ink-3 sm:inline">{step + 1} of {STEPS.length}</span>
        </div>
      </footer>
    </div>
  );
}

function H({ title, body }: { title: string; body: string }) {
  return (
    <div>
      <motion.h1 variants={rise} className="wide text-[34px] leading-[1] text-ink min-[400px]:text-[40px] sm:text-[60px]">{title}</motion.h1>
      <motion.p variants={rise} className="mt-3 max-w-[50ch] text-[15.5px] leading-relaxed text-ink-2 sm:mt-5 sm:text-[16.5px]">{body}</motion.p>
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
      <motion.div variants={rise} className="mt-5 max-w-[520px] divide-y divide-line border-y border-line sm:mt-6">
        <Item label="Payout order" value="Seat order, locked when you join" />
        <Item label="Missed a round" value="Bond pays your share, you move back" />
        <Item label="The pot" value="Sent in the closing transaction" />
      </motion.div>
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
      <motion.div variants={rise} className="card mt-5 max-w-[520px] p-5 sm:mt-6">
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
      </motion.div>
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
      <motion.div variants={rise} className="mt-5 max-w-[520px] border-t border-line sm:mt-6">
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
      </motion.div>
    </div>
  );
}
