"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";

/**
 * An ajo card filling in, round by round, for a six seat circle. In round 3 seat 5 misses:
 * the bond covers the share and the chip moves seat 5 to the back of the line.
 */
type Cell = "paid" | "missed" | "future" | "collected-paid" | "collected-missed";
const N = 6;
const ORDER = [0, 1, 2, 3, 5, 4];
const MISS = { seat: 4, round: 2 };

function cellAt(s: number, r: number, t: number): Cell {
  const at = r * (N + 1) + s;
  if (t <= at) return "future";
  const missed = s === MISS.seat && r === MISS.round;
  const roundDone = t > r * (N + 1) + N;
  if (roundDone && ORDER[r] === s) return missed ? "collected-missed" : "collected-paid";
  return missed ? "missed" : "paid";
}

function Mark({ cell }: { cell: Cell }) {
  if (cell === "paid" || cell === "collected-paid")
    return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>;
  if (cell === "missed" || cell === "collected-missed")
    return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>;
  return null;
}

export function AjoCard() {
  const total = N * (N + 1) + 6;
  const [t, setT] = useState(total - 6);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setT(0);
    const id = setInterval(() => setT((v) => (v + 1) % total), 260);
    return () => clearInterval(id);
  }, [total]);
  const round = Math.min(N - 1, Math.floor(t / (N + 1)));
  const missedYet = t > MISS.round * (N + 1) + MISS.seat;
  return (
    <figure className="card w-full max-w-[460px] p-5 sm:p-6" aria-label="Illustration of an ajo card for a six seat circle">
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <div className="wide text-[20px] text-ink">Ajo card</div>
          <div className="text-[13px] text-ink-3">Six seats, one pot a round</div>
        </div>
        <div className="num text-[13px] font-bold text-ember">Round {round + 1} of {N}</div>
      </div>
      <table className="mt-4 w-full border-separate border-spacing-[4px]">
        <thead>
          <tr>
            <th className="w-[58px]"><span className="sr-only">Seat</span></th>
            {Array.from({ length: N }, (_, r) => <th key={r} className={`num text-[12px] font-semibold ${r === round ? "text-ember" : "text-ink-3"}`}>{r + 1}</th>)}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: N }, (_, s) => (
            <tr key={s}>
              <th scope="row" className="whitespace-nowrap pr-1 text-left text-[13px] font-semibold text-ink-2">Seat {s + 1}</th>
              {Array.from({ length: N }, (_, r) => {
                const v = cellAt(s, r, t);
                const cls = v === "collected-paid" || v === "collected-missed" ? "bg-orange text-on-orange" : v === "paid" ? "bg-sand text-paid" : v === "missed" ? "bg-missed/10 text-missed" : "border border-line";
                return (
                  <td key={r} className={`aspect-square rounded-[5px] text-center align-middle transition-colors duration-300 ${cls}`}>
                    {v !== "future" && <motion.span initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="inline-flex"><Mark cell={v} /></motion.span>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption className="mt-4 min-h-[42px] border-t border-line pt-3 text-[13.5px] leading-snug text-ink-2">
        {missedYet ? <>Seat 5 missed round 3. The bond covered the share, so the pot stayed whole, and seat 5 now collects last.</> : <>Every tick is a payment the chip accepted. Orange is the seat that took the pot.</>}
      </figcaption>
    </figure>
  );
}
