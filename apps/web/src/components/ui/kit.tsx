"use client";
import Link from "next/link";
import { useEffect, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { DEPLOYMENT } from "@/lib/alajo/network";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/* ---------- actions ---------- */

type ActProps = { children: ReactNode; tone?: "orange" | "ink" | "line"; size?: "md" | "sm"; className?: string; disabled?: boolean; full?: boolean };
const actCls = (tone: ActProps["tone"] = "orange", size: ActProps["size"] = "md", full?: boolean, className = "") =>
  cx("act", `act-${tone}`, size === "sm" && "act-sm", full && "w-full", className);

export function Button({ children, tone, size, className, disabled, full, onClick, type = "button" }: ActProps & { onClick?: () => void; type?: "button" | "submit" }) {
  return <button type={type} disabled={disabled} onClick={onClick} className={actCls(tone, size, full, className)}>{children}</button>;
}

export function ButtonLink({ children, href, tone, size, className, full }: ActProps & { href: string }) {
  return <Link href={href} className={actCls(tone, size, full, className)}>{children}</Link>;
}

/** Inline text action with a drawn arrow. */
export function Arrow({ href, children, className = "" }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link href={href} className={cx("group inline-flex items-center gap-1.5 text-[14.5px] font-bold text-ink underline decoration-line-2 decoration-[1.5px] underline-offset-[5px] hover:decoration-orange", className)}>
      {children}
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-hover:translate-x-0.5"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
    </Link>
  );
}

/* ---------- labels and figures ---------- */

export function Tag({ children, tone = "plain", className = "" }: { children: ReactNode; tone?: "plain" | "orange" | "paid" | "missed"; className?: string }) {
  return <span className={cx("tag", tone !== "plain" && `tag-${tone}`, className)}>{children}</span>;
}

/** One line of a ledger: label left, value right in tabular ink. */
export function Item({ label, value, hint, tone, strong }: { label: ReactNode; value: ReactNode; hint?: ReactNode; tone?: "paid" | "missed"; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3">
      <div className="min-w-0">
        <div className={cx("text-[14.5px]", strong ? "font-bold text-ink" : "text-ink-2")}>{label}</div>
        {hint && <div className="mt-0.5 text-[12.5px] leading-snug text-ink-3">{hint}</div>}
      </div>
      <div className={cx("num max-w-[60%] text-right leading-snug", strong ? "text-[17px] font-bold" : "text-[15px] font-semibold", tone === "paid" ? "text-paid" : tone === "missed" ? "text-missed" : "text-ink")}>{value}</div>
    </div>
  );
}

/** The one big number on a screen. */
export function Figure({ value, unit, size = "lg", className = "" }: { value: ReactNode; unit?: string; size?: "md" | "lg" | "xl"; className?: string }) {
  const s = size === "xl" ? "text-[68px] sm:text-[104px]" : size === "lg" ? "text-[56px] sm:text-[80px]" : "text-[40px] sm:text-[52px]";
  return (
    <div className={cx("flex flex-wrap items-baseline gap-x-2.5", className)}>
      <span className={cx("wide-num text-ink", s)}>{value}</span>
      {unit && <span className="text-[15px] font-bold text-ink-2">{unit}</span>}
    </div>
  );
}

/** Page or section heading with an optional plain-sentence lead. */
export function Heading({ title, lead, action, as: H = "h2", size = "md" }: { title: ReactNode; lead?: ReactNode; action?: ReactNode; as?: "h1" | "h2" | "h3"; size?: "lg" | "md" | "sm" }) {
  const s = size === "lg" ? "text-[40px] sm:text-[56px]" : size === "md" ? "text-[24px] sm:text-[28px]" : "text-[18px]";
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <H className={cx("wide text-ink", s)}>{title}</H>
        {lead && <p className={cx("mt-2 max-w-[60ch] text-ink-2", size === "lg" ? "text-[16px] sm:text-[17px]" : "text-[14.5px]")}>{lead}</p>}
      </div>
      {action}
    </div>
  );
}

/* ---------- states ---------- */

export function Skeleton({ className = "h-5 w-24" }: { className?: string }) {
  return <span className={cx("sk", className)} />;
}

/** Plain line saying where the numbers come from. Shown wherever balances appear. */
export function DataNote({ className = "" }: { className?: string }) {
  if (!DEPLOYMENT?.dataNote) return null;
  return (
    <p className={cx("flex items-start gap-2 text-[12.5px] leading-snug text-ink-3", className)}>
      <svg width="12" height="12" viewBox="0 0 12 12" className="mt-[3px] shrink-0" aria-hidden><rect x="1" y="1" width="10" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M6 3.5v3M6 8.2v.3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
      {DEPLOYMENT.dataNote}
    </p>
  );
}

export function ErrorLine({ message, className = "" }: { message: string | null; className?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className={cx("flex items-start gap-2.5 rounded-[8px] border border-missed/30 bg-missed/8 px-3.5 py-3 text-[14px] font-semibold text-missed", className)}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="mt-0.5 shrink-0"><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.5v.2" /></svg>
      {message}
    </p>
  );
}

/** A centred page-level state: art, a line, a reason, one action. */
export function Empty({ title, body, action, art, className = "" }: { title: string; body: string; action?: ReactNode; art?: ReactNode; className?: string }) {
  return (
    <div className={cx("card flex flex-col items-center px-6 py-12 text-center", className)}>
      {art}
      <h2 className="wide mt-5 text-[26px] text-ink">{title}</h2>
      <p className="mt-2 max-w-sm text-[15px] text-ink-2">{body}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

/** Bottom sheet on phones, centred dialog from sm up. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    const o = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = o; };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <button aria-label="Close" className="absolute inset-0 bg-[#140d08]/55" onClick={onClose} />
          <motion.div role="dialog" aria-modal="true" aria-label={title}
            className="relative max-h-[92dvh] w-full max-w-[500px] overflow-y-auto rounded-t-[16px] border border-line bg-card px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3 sm:rounded-[14px] sm:px-7 sm:pt-6"
            initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 40 }} transition={{ type: "spring", damping: 32, stiffness: 340 }}>
            <div className="mx-auto mb-4 h-1 w-10 rounded-sm bg-line-2 sm:hidden" />
            <div className="flex items-start justify-between gap-4">
              <h2 className="wide text-[26px] text-ink">{title}</h2>
              <button onClick={onClose} aria-label="Close" className="-mr-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-ink-2 hover:bg-sand">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
              </button>
            </div>
            <div className="mt-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** One block per seat or round. Filled blocks are done; the optional current block is orange. */
export function Segments({ value, max, current, className = "", tall }: { value: number; max: number; current?: boolean; className?: string; tall?: boolean }) {
  return (
    <div className={cx("flex gap-[3px]", className)} role="progressbar" aria-valuenow={value} aria-valuemax={max} aria-valuemin={0}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={cx("flex-1 rounded-[2px]", tall ? "h-2.5" : "h-1.5", i < value ? "bg-ink" : current && i === value ? "bg-orange" : "bg-ink/12")} />
      ))}
    </div>
  );
}

/** Bar for continuous amounts (a bond running down). */
export function Meter({ value, max, tone = "ink", className = "" }: { value: number; max: number; tone?: "ink" | "missed"; className?: string }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div className={cx("h-2 overflow-hidden rounded-[2px] bg-ink/10", className)}>
      <motion.div className={cx("h-full", tone === "missed" ? "bg-missed" : "bg-ink")} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.7, ease: [0.25, 1, 0.3, 1] }} />
    </div>
  );
}

/** Seat token: the seat number in a squared chip. You is filled ink. */
export function SeatToken({ seat, me, state = "plain", size = 36 }: { seat: number; me?: boolean; state?: "plain" | "collected" | "next" | "missed" | "open"; size?: number }) {
  const cls = state === "open" ? "border-[1.5px] border-dashed border-line-2 text-ink-3"
    : me ? "bg-ink text-paper"
    : state === "collected" ? "bg-ink/85 text-paper"
    : state === "next" ? "bg-orange text-on-orange"
    : state === "missed" ? "border-[1.5px] border-missed text-missed"
    : "bg-sand text-ink";
  return <span style={{ width: size, height: size }} className={cx("num inline-flex shrink-0 items-center justify-center rounded-[8px] text-[13.5px] font-bold", cls)}>{seat + 1}</span>;
}
