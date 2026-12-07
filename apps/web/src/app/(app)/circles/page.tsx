"use client";
import { useCallback, useMemo, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useCircles, useTx } from "@/lib/alajo/hooks";
import { useWallet } from "@/lib/alajo/wallet";
import { createCircle } from "@/lib/alajo/client";
import { fmtPeriod, fmtToken, parseToken } from "@/lib/alajo/format";
import { DEPLOYMENT, PRELAUNCH, WALLET_CTA } from "@/lib/alajo/network";
import { Button, DataNote, Empty, ErrorLine, Heading, Item, Sheet, Skeleton, cx } from "@/components/ui/kit";
import { CircleRows, OpenSeatCard } from "@/components/circles/CircleRows";
import { CircleRing } from "@/components/art/CircleRing";
import { TxNote } from "@/components/circle/TxNote";
import { walkAwayExposure } from "@/lib/alajo/bonds";

const PERIODS = [
  { label: "Daily", secs: 86400 },
  { label: "Weekly", secs: 7 * 86400 },
  { label: "Every 2 weeks", secs: 14 * 86400 },
  { label: "Monthly", secs: 30 * 86400 },
];
type Filter = "open" | "mine" | "running";

export default function Circles() {
  const { data, loading, error } = useCircles();
  const [sheet, setSheet] = useState(false);
  useEffect(() => { if (new URLSearchParams(window.location.search).get("start") === "1") setSheet(true); }, []);
  const mine = useMemo(() => (data ?? []).filter((c) => c.me), [data]);
  const joinable = useMemo(() => (data ?? []).filter((c) => !c.me && c.phase === "open"), [data]);
  const others = useMemo(() => (data ?? []).filter((c) => !c.me && c.phase !== "open"), [data]);
  const [pick, setPick] = useState<Filter | null>(null);
  const filter: Filter = pick ?? (joinable.length ? "open" : "mine");
  const counts: Record<Filter, number> = { open: joinable.length, mine: mine.length, running: others.length };
  const labels: Record<Filter, string> = { open: "Open seats", mine: "Yours", running: "Running" };

  return (
    <div>
      <Heading as="h1" size="lg" title="Circles" lead="Take an open seat, or start a circle and send the link to the people you save with."
        action={<Button onClick={() => setSheet(true)}>Start a circle</Button>} />
      <ErrorLine message={error} className="mt-5" />

      <div className="mt-8 flex gap-2" role="tablist" aria-label="Filter circles">
        {(Object.keys(labels) as Filter[]).map((f) => (
          <button key={f} role="tab" aria-selected={filter === f} onClick={() => setPick(f)}
            className={cx("inline-flex h-10 items-center gap-2 rounded-[8px] px-3.5 text-[14px] font-bold transition-colors",
              filter === f ? "bg-ink text-paper" : "border-[1.5px] border-line text-ink-2 hover:border-line-2 hover:text-ink")}>
            {labels[f]}<span className={cx("num text-[12.5px]", filter === f ? "text-paper/70" : "text-ink-3")}>{counts[f]}</span>
          </button>
        ))}
      </div>

      <div className="mt-5">
        {loading && !data ? (
          <div className="card p-5"><Skeleton className="h-5 w-48" /><Skeleton className="mt-4 h-5 w-72" /><Skeleton className="mt-4 h-5 w-60" /></div>
        ) : filter === "open" ? (
          joinable.length
            ? <div className="tiles">{joinable.map((c) => <OpenSeatCard key={c.id.toString()} c={c} />)}</div>
            : <Empty title="No open seats right now" body="Start a circle and send the link to the people you want in it." action={<Button onClick={() => setSheet(true)}>Start a circle</Button>} />
        ) : filter === "mine" ? (
          mine.length ? <CircleRows list={mine} /> : <Empty title="You are not in a circle yet" body="Take an open seat, or start your own and take seat 1." action={<Button onClick={() => setPick("open")} tone="line">See open seats</Button>} />
        ) : others.length ? <CircleRows list={others} /> : <Empty title="Nothing running yet" body="Circles appear here once every seat is taken and round 1 begins." />}
      </div>
      <DataNote className="mt-8" />
      <CreateSheet open={sheet} onClose={() => setSheet(false)} />
    </div>
  );
}

function CreateSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { wallet, connect } = useWallet();
  const router = useRouter();
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("10");
  const [seats, setSeats] = useState(5);
  const [period, setPeriod] = useState(PERIODS[1].secs);
  // bond in shares; null follows the default, N minus 1, as the seat count changes
  const [bondPick, setBondPick] = useState<number | null>(null);
  const bondShares = Math.min(bondPick ?? seats - 1, seats - 1);
  const [formErr, setFormErr] = useState<string | null>(null);

  const make = useCallback(async () => {
    if (!wallet) throw new Error("no wallet");
    const contribution = parseToken(amount);
    return createCircle(wallet, { contribution, bond: contribution * BigInt(bondShares), periodSecs: period, size: seats, name: name.trim() });
  }, [wallet, amount, period, seats, name, bondShares]);
  const tx = useTx(make);

  let contribution = 0n;
  try { contribution = parseToken(amount); } catch { contribution = 0n; }
  const pot = contribution * BigInt(seats);
  const fee = (pot * BigInt(DEPLOYMENT?.feeBps ?? 0)) / 10_000n;
  const bond = contribution * BigInt(bondShares);
  const exposure = walkAwayExposure(seats, contribution, bond);

  const submit = async () => {
    setFormErr(null);
    if (!name.trim()) return setFormErr("Give the circle a name.");
    if (name.trim().length > 48) return setFormErr("Keep the name under 48 characters.");
    if (contribution <= 0n) return setFormErr("Enter an amount above zero.");
    const r = await tx.run();
    if (r && "id" in r) router.push(`/circle/${(r as { id: bigint }).id}`);
  };

  return (
    <Sheet open={open} onClose={onClose} title="Start a circle">
      {PRELAUNCH ? (
        <div>
          <p className="text-[15px] leading-relaxed text-ink-2">Starting a circle needs the Alajo contract on X Layer mainnet, and it is not deployed yet. Nothing is lost by waiting: the first circle you start will run on the real chip from its first round.</p>
          <Button full tone="line" className="mt-5" onClick={onClose}>Close</Button>
        </div>
      ) : !wallet ? (
        <div>
          <p className="text-[15px] text-ink-2">You take seat 1, so you collect first. Use a wallet to continue.</p>
          <Button full className="mt-5" onClick={connect}>{WALLET_CTA}</Button>
        </div>
      ) : (
        <div className="space-y-5">
          <label className="block">
            <span className="text-[14px] font-bold text-ink">Name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={48} placeholder="Friday circle" className="field mt-2" />
          </label>
          <label className="block">
            <span className="text-[14px] font-bold text-ink">Each seat pays</span>
            <div className="relative mt-2">
              <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" className="field num pr-20" />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[14px] font-bold text-ink-3">USDT0</span>
            </div>
          </label>
          <fieldset>
            <legend className="text-[14px] font-bold text-ink">Seats</legend>
            <div className="mt-2 grid grid-cols-7 gap-1.5">
              {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                <button key={n} type="button" onClick={() => setSeats(n)} aria-pressed={seats === n}
                  className={cx("num h-11 rounded-[7px] text-[15px] font-bold transition-colors", seats === n ? "bg-ink text-paper" : "bg-sand text-ink hover:bg-line")}>{n}</button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="text-[14px] font-bold text-ink">How often</legend>
            <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {PERIODS.map((p) => (
                <button key={p.secs} type="button" onClick={() => setPeriod(p.secs)} aria-pressed={period === p.secs}
                  className={cx("h-11 rounded-[7px] text-[14px] font-bold transition-colors", period === p.secs ? "bg-ink text-paper" : "bg-sand text-ink hover:bg-line")}>{p.label}</button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="text-[14px] font-bold text-ink">Bond per seat</legend>
            <p className="mt-1 text-[13px] leading-snug text-ink-2">Shares each seat locks at the start. Missed rounds are paid from it.</p>
            <div className="mt-2 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${Math.max(seats - 1, 1)}, minmax(0, 1fr))` }}>
              {Array.from({ length: seats - 1 }, (_, i) => i + 1).map((n) => (
                <button key={n} type="button" onClick={() => setBondPick(n)} aria-pressed={bondShares === n} aria-label={`${n} ${n === 1 ? "share" : "shares"}`}
                  className={cx("num h-11 rounded-[7px] text-[15px] font-bold transition-colors", bondShares === n ? "bg-ink text-paper" : "bg-sand text-ink hover:bg-line")}>{n}</button>
              ))}
            </div>
            <div className={cx("mt-3 rounded-[8px] px-3.5 py-3 text-[13.5px] leading-snug", exposure === 0n ? "bg-paid/10 text-ink" : "bg-missed/10 text-ink")}>
              <span className="font-bold">{fmtToken(bond)} USDT0{bondShares === seats - 1 ? ", full cover." : "."}</span>{" "}
              {exposure === 0n
                ? "Even if the first collector stops paying, every seat that keeps paying gets a whole pot."
                : <>If the first collector stops paying, the others are short up to <span className="num font-bold">{fmtToken(exposure)} USDT0</span> between them. {seats - 1} shares covers it.</>}
            </div>
          </fieldset>
          <div className="well flex items-center gap-4 p-4">
            <div className="w-[72px] shrink-0"><CircleRing size={72} labels={false} seats={Array.from({ length: seats }, (_, i) => ({ state: i === 0 ? "next" : "plain" }))} /></div>
            <div className="min-w-0 divide-y divide-line">
              <Item label="Each pot" value={`${fmtToken(pot - fee)} USDT0`} strong />
              <p className="pt-2 text-[13px] leading-snug text-ink-2">Paid {fmtPeriod(period)} for {seats} rounds after the {(DEPLOYMENT?.feeBps ?? 0) / 100}% fee. Every seat locks {bondShares} {bondShares === 1 ? "share" : "shares"} as a bond. You take seat 1.</p>
            </div>
          </div>
          <ErrorLine message={formErr} />
          <Button full disabled={tx.status === "pending"} onClick={submit}>{tx.status === "pending" ? "Creating" : "Create and take seat 1"}</Button>
          <TxNote tx={tx} />
        </div>
      )}
    </Sheet>
  );
}
