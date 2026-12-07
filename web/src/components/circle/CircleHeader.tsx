"use client";
import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { useCircleCtx } from "./CircleContext";
import { Skeleton, Tag } from "@/components/ui/kit";
import { fmtPeriod, fmtToken } from "@/lib/alajo/format";

const RUNNING = [
  { seg: "", label: "Overview" },
  { seg: "/contribute", label: "Pay" },
  { seg: "/order", label: "Order" },
  { seg: "/payout", label: "Payout" },
  { seg: "/penalty", label: "Record" },
];
const OPEN = [{ seg: "", label: "Overview" }, { seg: "/join", label: "Join" }, { seg: "/order", label: "Order" }];

/** Circle title block, invite link, and the section rule shared by every circle screen. */
export function CircleHeader() {
  const { id, circle } = useCircleCtx();
  const path = usePathname();
  const base = `/circle/${id}`;
  const tabs = circle?.phase === "open" ? OPEN : RUNNING;
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = `${window.location.origin}${base}${circle?.phase === "open" ? "/join" : ""}`;
    try {
      if (navigator.share) await navigator.share({ title: circle?.name ?? "Alajo circle", url });
      else { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1600); }
    } catch { /* closed the share sheet */ }
  };
  return (
    <div className="mb-7 sm:mb-9">
      <Link href="/circles" className="inline-flex items-center gap-1 text-[14px] font-semibold text-ink-2 hover:text-ink">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m14.5 6-6 6 6 6" /></svg>
        All circles
      </Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          {circle ? <h1 className="wide break-words text-[34px] text-ink sm:text-[48px]">{circle.name}</h1> : <Skeleton className="h-10 w-56" />}
          {circle && (
            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2 text-[14.5px] text-ink-2">
              <span className="num">{fmtToken(circle.contribution, 6, 0)} USDT0 {fmtPeriod(circle.period)}</span>
              <span className="h-1 w-1 rounded-full bg-ink-3" />
              <span>{circle.size} seats</span>
              <span className="h-1 w-1 rounded-full bg-ink-3" />
              <span className="num">bond {fmtToken(circle.bond, 6, 0)} USDT0</span>
            </div>
          )}
        </div>
        {circle && (
          <div className="flex flex-wrap items-center gap-2">
            {circle.phase === "open" && <Tag tone="orange">{circle.size - circle.joined} seat{circle.size - circle.joined === 1 ? "" : "s"} open</Tag>}
            {circle.phase === "running" && <Tag>Round {circle.round + 1} of {circle.size}</Tag>}
            {circle.phase === "finished" && <Tag tone="paid">Complete</Tag>}
            {circle.me && <Tag>You hold seat {circle.me.seat + 1}</Tag>}
            <button onClick={share} className="act act-line act-sm">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9.5 14.5 14.5 9.5M8 11l-2 2a3.5 3.5 0 0 0 5 5l2-2M16 13l2-2a3.5 3.5 0 0 0-5-5l-2 2" /></svg>
              {copied ? "Link copied" : circle.phase === "open" ? "Invite" : "Share"}
            </button>
          </div>
        )}
      </div>
      <nav className="no-scrollbar mt-6 flex gap-6 overflow-x-auto border-b border-line sm:gap-8" aria-label="Circle sections">
        {tabs.map((t) => {
          const href = base + t.seg;
          const on = path === href;
          return (
            <Link key={t.seg} href={href} aria-current={on ? "page" : undefined}
              className={`relative shrink-0 pb-3 text-[15px] font-bold transition-colors ${on ? "text-ink" : "text-ink-3 hover:text-ink"}`}>
              {t.label}
              {on && <span className="absolute inset-x-0 -bottom-px h-[3px] rounded-t-sm bg-orange" />}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
