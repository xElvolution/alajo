"use client";
import { useEffect, useMemo, useState } from "react";
import { useCircles } from "@/lib/alajo/hooks";
import { chipInfo, chipStep, type CircleView } from "@/lib/alajo/client";
import { CHIP, OP, decodeOutputs, decodeState, packInput, type ChipOutputs } from "@/lib/alajo/chip";
import { DEPLOYMENT, PRELAUNCH } from "@/lib/alajo/network";
import { friendlyError } from "@/lib/alajo/errors";
import { shortAddr } from "@/lib/alajo/format";
import proof from "@alajo/chain/data/proof.json";
import { Button, DataNote, ErrorLine, Heading, Item, Skeleton, cx } from "@/components/ui/kit";
import { ChipPackage } from "@/components/art/ChipPackage";

type Info = Awaited<ReturnType<typeof chipInfo>>;

export default function ChipPage() {
  const [info, setInfo] = useState<Info | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { if (PRELAUNCH) return; chipInfo().then(setInfo).catch((e) => setErr(friendlyError(e))); }, []);

  return (
    <div className="space-y-14">
      <section className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-center">
        <div>
          <p className="text-[15px] font-semibold text-ink-2">{DEPLOYMENT ? "TapeOut circuit " + DEPLOYMENT.chipId.toString() + " on X Layer" : "TapeOut circuit, proven and ready for X Layer"}</p>
          <h1 className="wide mt-2 text-[44px] text-ink sm:text-[64px]">The rules are a chip</h1>
          <p className="mt-4 max-w-[54ch] text-[16px] leading-relaxed text-ink-2">
            Who collects, who has paid and who missed are decided by a sequential circuit of {CHIP.nand} NAND gates and {CHIP.latch} latches, taped out on a TapeOut processor. The contract keeps the money and the clock, stores the chip&apos;s state, and does exactly what each beat answers. Nobody can edit the circuit, including us.
          </p>
          <dl className="mt-7 grid max-w-[520px] grid-cols-2 gap-x-8 border-t border-line">
            {[
              ["Elements in the netlist", info ? info.gates.toLocaleString("en-US") : PRELAUNCH ? (CHIP.nand + CHIP.latch).toLocaleString("en-US") : null],
              ["Netlist", `${CHIP.bytes.toLocaleString("en-US")} bytes`],
              ["Transitions proved", "4,294,967,296"],
              ["Mismatches", "0"],
            ].map(([k, v]) => (
              <div key={k} className="border-b border-line py-3.5">
                <dt className="text-[13px] text-ink-3">{k}</dt>
                <dd className="num mt-0.5 text-[17px] font-bold text-ink">{v ?? <Skeleton className="h-5 w-16" />}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="card flex justify-center px-1 py-6 sm:px-8 sm:py-8"><ChipPackage /></div>
      </section>
      <ErrorLine message={err} />

      <section>
        <Heading title="Ask the chip" lead="Pick a live circle, ask a question, and the real processor answers through a free read. Nothing is written." />
        <div className="mt-6">{PRELAUNCH ? <ChipPending /> : <Decoder />}</div>
      </section>

      <section className="grid gap-10 lg:grid-cols-3 lg:gap-12">
        {[
          ["State, 24 latches", "Three rows of eight bits, one per seat: who has collected, who missed and was moved back, and who has paid this round."],
          ["Input, 8 bits", "The operation (pay, close or read), which seat is paying, and the circle size. The contract builds it; the chip judges it."],
          ["Output, 15 bits", "Payment accepted, payout or not, the recipient seat, one slash bit per seat, circle done, and everyone paid."],
        ].map(([t, b], i) => (
          <div key={t} className="border-t-[3px] border-ink pt-4">
            <div className="wide-num text-[15px] text-ember">0{i + 1}</div>
            <h3 className="mt-2 text-[17px] font-bold text-ink">{t}</h3>
            <p className="mt-2 text-[14.5px] leading-relaxed text-ink-2">{b}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-8 lg:grid-cols-[1fr_1.2fr] lg:gap-14">
        <div>
          <Heading title="Proof" lead="Every state and every input was run through the netlist and compared against a plain reference model before tape-out." />
          <p className="mt-4 text-[14px] text-ink-2">Run it yourself with <span className="mono rounded-[4px] bg-sand px-1.5 py-0.5 text-ink">node circuit/prove.mjs</span> in the repository.</p>
        </div>
        <div className="slab-night p-6 sm:p-7">
          <div className="divide-y divide-line">
            <Item label="Transitions checked" value={proof.transitions.toLocaleString("en-US")} />
            <Item label="Mismatches" value="0" tone="paid" />
            <Item label="Netlist SHA-256" value={<span className="mono break-all">{proof.netlistSha256.slice(0, 20)}…</span>} />
            {info && <Item label="Processor" value={<span className="mono">{shortAddr(info.cpu)}</span>} />}
            {info && <Item label="Chip owner" value={<span className="mono">{shortAddr(info.owner)}</span>} />}
          </div>
        </div>
      </section>
      <DataNote />
    </div>
  );
}

function Bits({ label, mask, size, tone }: { label: string; mask: number; size: number; tone: "ink" | "missed" | "paid" }) {
  const on = tone === "ink" ? "bg-ink text-paper" : tone === "missed" ? "bg-missed text-paper" : "bg-paid text-paper";
  return (
    <div className="grid grid-cols-[92px_1fr] items-center gap-3">
      <span className="text-[13.5px] font-semibold text-ink-2">{label}</span>
      <div className="grid grid-cols-8 gap-1.5">
        {Array.from({ length: 8 }, (_, i) => {
          const bit = (mask >> i) & 1;
          return <span key={i} title={`seat ${i + 1}`} className={cx("num flex aspect-square max-h-9 items-center justify-center rounded-[6px] text-[12.5px] font-bold",
            i >= size ? "border border-dashed border-line-2 text-ink-3" : bit ? on : "bg-sand text-ink-3")}>{i + 1}</span>;
        })}
      </div>
    </div>
  );
}

function ChipPending() {
  return (
    <div className="card p-6 sm:p-8">
      <h3 className="wide text-[24px] text-ink">The chip goes on chain with the contract</h3>
      <p className="mt-2 max-w-[60ch] text-[15px] leading-relaxed text-ink-2">Asking the chip means a free read against the processor on X Layer, so it needs Alajo's chip to be taped out there first. That happens in the same step as the contract deployment. Until then the proof below is the check: every state and every input, run against a plain reference model, with no mismatch.</p>
    </div>
  );
}

function Decoder() {
  const { data } = useCircles();
  const running = useMemo(() => (data ?? []).filter((c) => c.phase !== "open"), [data]);
  const [pick, setPick] = useState<string | null>(null);
  const c: CircleView | undefined = running.find((x) => x.id.toString() === pick) ?? running[0];
  const [op, setOp] = useState<number>(OP.CLOSE);
  const [seat, setSeat] = useState(0);
  const [res, setRes] = useState<null | { out: ChipOutputs; next: ReturnType<typeof decodeState> }>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { setRes(null); }, [pick, op, seat]);

  if (!c) return <div className="card p-6"><Skeleton className="h-24 w-full" /></div>;
  const ask = async () => {
    setBusy(true); setErr(null);
    try {
      const r = await chipStep(c.stateHex, packInput(op, seat, c.size));
      setRes({ out: decodeOutputs(r.outputs), next: decodeState(r.state) });
    } catch (e) { setErr(friendlyError(e)); } finally { setBusy(false); }
  };
  const seg = (on: boolean) => cx("h-11 rounded-[7px] px-3 text-[14px] font-bold transition-colors", on ? "bg-ink text-paper" : "bg-sand text-ink hover:bg-line");
  return (
    <div className="card grid overflow-hidden lg:grid-cols-2">
      <div className="p-5 sm:p-7">
        <div className="text-[13px] font-semibold text-ink-3">Circle</div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {running.map((x) => <button key={x.id.toString()} onClick={() => setPick(x.id.toString())} className={seg(x.id === c.id)}>{x.name}</button>)}
        </div>
        <div className="mt-6 space-y-2.5">
          <Bits label="Collected" mask={c.state.received} size={c.size} tone="ink" />
          <Bits label="Moved back" mask={c.state.deferred} size={c.size} tone="missed" />
          <Bits label="Paid now" mask={c.state.paid} size={c.size} tone="paid" />
        </div>
        <p className="mono mt-4 text-ink-3">state = {c.stateHex}</p>
      </div>
      <div className="border-t border-line bg-sand/50 p-5 sm:p-7 lg:border-l lg:border-t-0">
        <div className="text-[13px] font-semibold text-ink-3">Question</div>
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          <button onClick={() => setOp(OP.CLOSE)} className={seg(op === OP.CLOSE)}>Close the round</button>
          <button onClick={() => setOp(OP.CONTRIBUTE)} className={seg(op === OP.CONTRIBUTE)}>A seat pays</button>
        </div>
        {op === OP.CONTRIBUTE && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {Array.from({ length: c.size }, (_, i) => <button key={i} onClick={() => setSeat(i)} className={cx(seg(seat === i), "num w-11 px-0")}>{i + 1}</button>)}
          </div>
        )}
        <Button full className="mt-5" disabled={busy} onClick={ask}>{busy ? "Asking" : "Run one beat on the chip"}</Button>
        <ErrorLine message={err} className="mt-3" />
        {res && (
          <div className="mt-5 border-l-[3px] border-orange pl-4">
            <div className="text-[14px] font-bold text-ink">The chip answers</div>
            <p className="mt-1.5 text-[15px] leading-relaxed text-ink">
              {op === OP.CONTRIBUTE
                ? res.out.accepted ? `Accepted. Seat ${seat + 1} is marked paid${res.out.allPaid ? ", and that completes the round" : ""}.` : `Refused. Seat ${seat + 1} has already paid this round.`
                : res.out.payout ? `Pay seat ${res.out.recipient + 1}.${res.out.slash ? ` Cover ${maskSeats(res.out.slash)} from bond and move them back.` : " Nobody missed."}${res.out.done ? " That completes the circle." : ""}` : "No payout: every seat has collected."}
            </p>
            <p className="mono mt-2 text-ink-3">eth_call on the processor · nothing written</p>
          </div>
        )}
      </div>
    </div>
  );
}

const maskSeats = (m: number) => Array.from({ length: 8 }, (_, i) => i).filter((i) => (m >> i) & 1).map((i) => `seat ${i + 1}`).join(", ");
