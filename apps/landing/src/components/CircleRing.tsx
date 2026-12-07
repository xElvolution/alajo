"use client";
import { motion } from "framer-motion";
import { arcPath, segMid } from "./geometry";

export type SeatState = "plain" | "collected" | "next" | "missed" | "open";
const FILL: Record<SeatState, string> = { plain: "var(--sand)", collected: "var(--ink)", next: "var(--orange)", missed: "var(--card)", open: "transparent" };

/** Seats as segments of one ring around the pot, clockwise from the top in payout order. */
export function CircleRing({ seats, size = 240, center, caption }: { seats: SeatState[]; size?: number; center?: string; caption?: string }) {
  const n = seats.length, c = size / 2, r1 = size / 2 - 30, r0 = r1 - Math.max(16, size * 0.085);
  return (
    <svg width="100%" viewBox={`0 0 ${size} ${size}`} style={{ maxWidth: size }} role="img" aria-label={`${n} seats`} className="text-ink">
      {seats.map((s, i) => {
        const lab = segMid(c, c, r1 + 17, i, n);
        return (
          <g key={i}>
            <motion.path d={arcPath(c, c, r0, r1, i, n, n > 6 ? 5 : 6)} fill={FILL[s]} stroke={s === "missed" ? "var(--missed)" : s === "open" ? "var(--line-2)" : "none"}
              strokeWidth={s === "missed" ? 2 : 1.5} strokeDasharray={s === "open" ? "4 4" : undefined}
              initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.06, duration: 0.35 }} />
            <text x={lab.x} y={lab.y + 4.5} textAnchor="middle" fontSize="13" fontWeight="650" fill="var(--ink-3)" style={{ fontFamily: "var(--font-hanken)" }}>{i + 1}</text>
          </g>
        );
      })}
      {center && <text x={c} y={c + (caption ? 4 : 10)} textAnchor="middle" fontSize={Math.round(Math.min(size * 0.13, r0 * 0.36))} fontWeight="800" fill="var(--ink)" style={{ fontFamily: "var(--font-archivo)", fontStretch: "108%", letterSpacing: "-0.04em" }}>{center}</text>}
      {caption && <text x={c} y={c + Math.round(Math.min(24, r0 * 0.34))} textAnchor="middle" fontSize={Math.min(12.5, Math.round(r0 * 0.21 * 10) / 10)} fontWeight="600" fill="var(--ink-3)" style={{ fontFamily: "var(--font-hanken)" }}>{caption}</text>}
    </svg>
  );
}
