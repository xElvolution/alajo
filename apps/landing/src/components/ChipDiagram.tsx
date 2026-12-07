"use client";
import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";

/**
 * The Alajo chip as a datasheet package. Inputs on the left pins, outputs on the right, the 24 latches as
 * three registers on the die: collected, moved back, paid. Labels are the real signal groups of the netlist.
 * In view it plays one short round: two seats pay, the round closes with seat 3 unpaid, seat 1 collects.
 * Under reduced motion it shows the finished round, still.
 */
const IN = [["op", "2 bits"], ["seat", "3 bits"], ["size", "3 bits"]] as const;
const OUT = [["accepted", "1"], ["payout", "1"], ["recipient", "3"], ["slash", "8"], ["done", "1"], ["allPaid", "1"]] as const;

type Beat = { say: string; ins: string[]; outs: string[]; set: [number, number][] };
const SCRIPT: Beat[] = [
  { say: "Seat 1 pays. The chip accepts and marks it paid.", ins: ["op", "seat", "size"], outs: ["accepted"], set: [[2, 0]] },
  { say: "Seat 2 pays. Accepted, marked paid.", ins: ["op", "seat", "size"], outs: ["accepted"], set: [[2, 1]] },
  { say: "The round closes. Seat 3 did not pay: slash it and move it back.", ins: ["op", "size"], outs: ["slash"], set: [[1, 2]] },
  { say: "Seat 1 is named recipient. The pot goes out in the same transaction.", ins: [], outs: ["payout", "recipient"], set: [[0, 0]] },
];
const ALL = SCRIPT.flatMap((b) => b.set);

export function ChipDiagram({ tone = "night", caption = true }: { tone?: "night" | "orange"; caption?: boolean }) {
  const o = tone === "orange";
  const body = o ? "#ff7a2f" : "#2a1f18", fg = o ? "#1e1712" : "#faf3ea", dim = o ? "#36261b" : "#b3a395", off = o ? "rgba(30,23,18,0.16)" : "rgba(250,243,234,0.13)";
  const lit = [o ? "#1e1712" : "#ff7a2f", o ? "#8f0f22" : "#ff8190", o ? "#0d5a31" : "#5fd08f"];
  const ref = useRef<SVGSVGElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const reduce = useReducedMotion();
  const [t, setT] = useState(-1);
  useEffect(() => {
    if (reduce || !inView) return;
    setT(0);
    const id = window.setInterval(() => setT((v) => (v + 1) % (SCRIPT.length + 1)), 1700);
    return () => window.clearInterval(id);
  }, [inView, reduce]);
  const still = reduce || t < 0;
  const beat = !still && t < SCRIPT.length ? SCRIPT[t] : null;
  const on = new Set((still ? ALL : SCRIPT.slice(0, Math.min(t + 1, SCRIPT.length)).flatMap((b) => b.set)).map(([r, i]) => r * 8 + i));
  const W = 460, H = 300, bx = 140, by = 30, bw = 180, bh = 240;
  const pinY = (i: number, n: number) => by + 30 + (i * (bh - 60)) / (n - 1);
  const say = beat?.say ?? (still ? "One round: seats 1 and 2 paid, seat 3 moved back, seat 1 collected." : "Next round starts clean.");
  return (
    <figure className="w-full">
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} width="100%" style={{ maxWidth: W }} role="img" className="mx-auto block text-ink"
        aria-label="Chip package: 8 input bits on the left, 15 output bits on the right, 24 latches inside">
        {IN.map(([n, b], i) => {
          const y = pinY(i, IN.length);
          const act = !!beat?.ins.includes(n);
          return (
            <g key={n}>
              <line x1={bx - 46} y1={y} x2={bx} y2={y} stroke="currentColor" strokeWidth="2" />
              <motion.line x1={bx - 46} y1={y} x2={bx} y2={y} stroke="var(--orange)" strokeWidth="2.5" initial={false}
                animate={{ pathLength: act ? 1 : 0, opacity: act ? 1 : 0 }} transition={{ duration: 0.45, ease: [0.25, 1, 0.3, 1] }} />
              <rect x={bx - 52} y={y - 4} width="8" height="8" rx="1.5" fill="var(--orange)" />
              <text x={bx - 60} y={y - 2} textAnchor="end" fontSize="14" fontWeight="700" fill="var(--ink)" style={{ fontFamily: "var(--font-jetbrains)" }}>{n}</text>
              <text x={bx - 60} y={y + 14} textAnchor="end" fontSize="11.5" fill="var(--ink-3)" style={{ fontFamily: "var(--font-hanken)" }}>{b}</text>
            </g>
          );
        })}
        {OUT.map(([n, b], i) => {
          const y = pinY(i, OUT.length);
          const act = !!beat?.outs.includes(n);
          return (
            <g key={n}>
              <line x1={bx + bw} y1={y} x2={bx + bw + 40} y2={y} stroke="currentColor" strokeWidth="2" />
              <motion.line x1={bx + bw} y1={y} x2={bx + bw + 40} y2={y} stroke="var(--orange)" strokeWidth="2.5" initial={false}
                animate={{ pathLength: act ? 1 : 0, opacity: act ? 1 : 0 }} transition={{ duration: 0.45, delay: 0.35, ease: [0.25, 1, 0.3, 1] }} />
              <motion.rect x={bx + bw + 38} y={y - 4} width="8" height="8" rx="1.5" initial={false} animate={{ fill: act ? "var(--orange)" : "currentColor" }} transition={{ delay: act ? 0.5 : 0 }} />
              <text x={bx + bw + 54} y={y + 4.5} fontSize="13" fontWeight="700" fill="var(--ink)" style={{ fontFamily: "var(--font-jetbrains)" }}>{n}<tspan fill="var(--ink-3)" fontWeight="500"> {b}</tspan></text>
            </g>
          );
        })}
        <rect x={bx} y={by} width={bw} height={bh} rx="10" fill={body} stroke="var(--line-2)" strokeWidth={o ? 0 : 1} />
        <g data-bg={body}>
          <circle cx={bx + 18} cy={by + 18} r="5" fill="none" stroke={fg} strokeOpacity=".5" strokeWidth="1.5" />
          <text x={bx + bw / 2} y={by + 52} textAnchor="middle" fontSize="22" fontWeight="800" fill={fg} style={{ fontFamily: "var(--font-archivo)", fontStretch: "112%", letterSpacing: "-0.03em" }}>alajo</text>
          <text x={bx + bw / 2} y={by + 72} textAnchor="middle" fontSize="11.5" fill={dim} style={{ fontFamily: "var(--font-jetbrains)" }}>465 NAND · 24 LATCH</text>
          {Array.from({ length: 3 }, (_, r) => Array.from({ length: 8 }, (_, i) => (
            <motion.rect key={`${r}-${i}`} x={bx + 22 + i * 17.5} y={by + 104 + r * 24} width="13" height="16" rx="2" initial={false}
              animate={{ fill: on.has(r * 8 + i) ? lit[r] : off }} transition={{ duration: 0.3, delay: on.has(r * 8 + i) ? 0.3 : 0 }} />
          )))}
          <text x={bx + bw / 2} y={by + 200} textAnchor="middle" fontSize="11.5" fill={dim} style={{ fontFamily: "var(--font-hanken)" }}>collected · moved back · paid</text>
          <text x={bx + bw / 2} y={by + 222} textAnchor="middle" fontSize="11.5" fill={dim} style={{ fontFamily: "var(--font-jetbrains)" }}>TAP-02 · X Layer</text>
        </g>
      </svg>
      {caption && <figcaption aria-live="polite" className="mx-auto mt-3 min-h-[2.8em] max-w-[44ch] text-center text-[13.5px] leading-snug text-ink-2">{say}</figcaption>}
    </figure>
  );
}
