"use client";
import { motion } from "framer-motion";
import type { CircleView } from "@/lib/alajo/client";
import { arcPath, segMid } from "./geometry";

export type SeatState = "plain" | "collected" | "next" | "missed" | "open";
export type RingSeat = { state: SeatState; paid?: boolean; me?: boolean };

const FILL: Record<SeatState, string> = {
  plain: "var(--sand)",
  collected: "var(--ink)",
  next: "var(--orange)",
  missed: "var(--card)",
  open: "transparent",
};

/** Seat states for a live circle, read from the chip state the contract stores. */
export function ringSeats(c: CircleView): RingSeat[] {
  return Array.from({ length: c.size }, (_, i) => {
    const s = c.seats[i];
    if (!s) return { state: "open" as const };
    const state: SeatState = s.collected ? "collected" : c.nextRecipient === i && c.phase === "running" ? "next" : s.deferred ? "missed" : "plain";
    return { state, paid: c.phase === "running" && s.paidThisRound, me: s.isMe };
  });
}

/**
 * The circle: every seat is one segment of a ring around the pot, in locked seat order clockwise from the top.
 * Ink segments have collected, the orange segment collects next, red outlined seats missed and moved back,
 * dashed seats are still open. A green square outside a seat means it has paid this round.
 */
export function CircleRing({ seats, size = 280, center, caption, labels = true }: { seats: RingSeat[]; size?: number; center?: string; caption?: string; labels?: boolean }) {
  const n = seats.length;
  const c = size / 2;
  const r1 = size / 2 - (labels ? 30 : 6);
  const r0 = r1 - Math.max(16, size * 0.085);
  const gap = n > 6 ? 5 : 6;
  return (
    <svg width="100%" viewBox={`0 0 ${size} ${size}`} style={{ maxWidth: size }} role="img"
      aria-label={`${n} seats. ${seats.filter((s) => s.state === "collected").length} collected.`} className="text-ink">
      {seats.map((s, i) => {
        const d = arcPath(c, c, r0, r1, i, n, gap);
        const lab = segMid(c, c, r1 + 17, i, n);
        const tick = segMid(c, c, (r0 + r1) / 2, i, n);
        return (
          <g key={i}>
            <motion.path d={d} fill={FILL[s.state]}
              stroke={s.state === "missed" ? "var(--missed)" : s.state === "open" ? "var(--line-2)" : s.me && s.state === "plain" ? "var(--ink)" : "none"}
              strokeWidth={s.state === "missed" || s.me ? 2 : 1.5} strokeDasharray={s.state === "open" ? "4 4" : undefined}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.05, duration: 0.35 }} />
            {s.paid && <rect x={tick.x - 5} y={tick.y - 5} width="10" height="10" rx="2" fill="var(--paid)" stroke={s.state === "collected" ? "var(--paper)" : "var(--card)"} strokeWidth="1.5" />}
            {labels && (
              <text x={lab.x} y={lab.y + 4.5} textAnchor="middle" fontSize={s.me ? 12.5 : 13} fontWeight={s.me ? 800 : 650}
                fill={s.me ? "var(--ink)" : "var(--ink-3)"} style={{ fontFamily: "var(--font-hanken)" }}>{s.me ? "You" : i + 1}</text>
            )}
          </g>
        );
      })}
      {center != null && (
        <>
          <text x={c} y={c + (caption ? 4 : 10)} textAnchor="middle" fontSize={Math.round(Math.min(size * 0.13, r0 * 0.36))} fontWeight="800"
            fill="var(--ink)" style={{ fontFamily: "var(--font-archivo)", fontStretch: "108%", letterSpacing: "-0.04em" }}>{center}</text>
          {caption && <text x={c} y={c + Math.round(Math.min(24, r0 * 0.34))} textAnchor="middle" fontSize={Math.min(12.5, Math.round(r0 * 0.21 * 10) / 10)} fontWeight="600" fill="var(--ink-3)" style={{ fontFamily: "var(--font-hanken)" }}>{caption}</text>}
        </>
      )}
    </svg>
  );
}
