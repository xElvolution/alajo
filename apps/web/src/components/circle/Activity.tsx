"use client";
import type { ActivityItem, CircleView } from "@/lib/alajo/client";
import { fmtToken, shortAddr } from "@/lib/alajo/format";
import { decodeOutputs } from "@/lib/alajo/chip";
import { Skeleton } from "@/components/ui/kit";

type Tone = "plain" | "paid" | "missed" | "pot" | "chip";

function who(c: CircleView | null, seat: number, member?: string, lower = false) {
  if (c?.seats[seat]?.isMe) return lower ? "you" : "You";
  return `Seat ${seat + 1}${member ? ` (${shortAddr(member)})` : ""}`;
}
const popcount = (x: number) => { let n = 0; while (x) { n += x & 1; x >>= 1; } return n; };

function line(a: ActivityItem, c: CircleView | null): { text: string; tone: Tone; amount?: string } {
  switch (a.kind) {
    case "joined": return { text: `${who(c, a.seat, a.member)} took seat ${a.seat + 1} and locked the bond`, tone: "plain" };
    case "started": return { text: "Every seat filled. Round 1 began", tone: "chip" };
    case "contributed": return { text: `${who(c, a.seat, a.member)} paid round ${a.round + 1}`, tone: "paid", amount: `+${fmtToken(a.amount)}` };
    case "slashed": return { text: `${who(c, a.seat, a.member)} missed round ${a.round + 1}. The share came from ${c?.seats[a.seat]?.backer ? "the backer's bond" : "the bond"} and the seat moved back`, tone: "missed", amount: `${fmtToken(a.amount)} from bond` };
    case "paidOut": return { text: `Round ${a.round + 1} pot went to ${who(c, a.seat, a.member, true)}`, tone: "pot", amount: fmtToken(a.amount) };
    case "roundClosed": {
      const o = decodeOutputs(a.outputs);
      return { text: `The chip closed round ${a.round + 1}${o.slash ? `, ${popcount(o.slash)} missed` : ", everyone paid"}`, tone: "chip" };
    }
    case "finished": return { text: "Every seat has collected. Bonds are free to withdraw", tone: "chip" };
    case "bondWithdrawn": return { text: c?.seats[a.seat]?.backer ? `What was left of seat ${a.seat + 1}'s bond went back to its backer` : `${who(c, a.seat, a.member)} withdrew the bond`, tone: "plain", amount: fmtToken(a.amount) };
    case "backed": return { text: `${shortAddr(a.backer)} posted the bond for ${who(c, a.seat, a.member, true)}, a family seat`, tone: "plain", amount: fmtToken(a.amount) };
    case "paidFor": return { text: `${shortAddr(a.payer)} paid round ${a.round + 1} for ${who(c, a.seat, a.member, true)}`, tone: "paid" };
    case "bondReturned": return { text: `Bond returned to backer ${shortAddr(a.to)}`, tone: "plain", amount: fmtToken(a.amount) };
  }
}

function Glyph({ tone }: { tone: Tone }) {
  const base = "flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px]";
  if (tone === "paid") return <span className={`${base} bg-sand text-paid`}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></span>;
  if (tone === "missed") return <span className={`${base} bg-missed/10 text-missed`}><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg></span>;
  if (tone === "pot") return <span className={`${base} bg-orange text-on-orange`}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v12M6.5 10.5 12 16l5.5-5.5M5 20h14" /></svg></span>;
  if (tone === "chip") return <span className={`${base} bg-ink text-paper`}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><rect x="7" y="7" width="10" height="10" rx="1.5" /><path d="M10 3.5V7M14 3.5V7M10 17v3.5M14 17v3.5" strokeLinecap="round" /></svg></span>;
  return <span className={`${base} border border-line text-ink-3`}><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg></span>;
}

/** The circle's day book, newest first. Every line is an event the contract emitted. */
export function ActivityList({ items, circle, limit = 12 }: { items: ActivityItem[] | null; circle: CircleView | null; limit?: number }) {
  if (!items) return <Skeleton className="h-48 w-full" />;
  const list = items.slice().reverse().slice(0, limit);
  if (!list.length) return <p className="py-6 text-[14.5px] text-ink-2">Nothing has happened in this circle yet.</p>;
  return (
    <ol className="divide-y divide-line">
      {list.map((a, i) => {
        const l = line(a, circle);
        return (
          <li key={`${a.tx}-${i}`} className="flex items-start gap-3 py-3">
            <Glyph tone={l.tone} />
            <div className="min-w-0 flex-1 pt-[3px]">
              <div className="text-[14.5px] leading-snug text-ink">{l.text}</div>
              <div className="num mt-0.5 text-[12px] text-ink-3">Block {a.block.toString()}</div>
            </div>
            {l.amount && <span className={`num shrink-0 pt-[3px] text-right text-[14px] font-bold ${l.tone === "missed" ? "text-missed" : l.tone === "paid" ? "text-paid" : "text-ink"}`}>{l.amount}</span>}
          </li>
        );
      })}
    </ol>
  );
}
