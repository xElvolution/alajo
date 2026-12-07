"use client";
import type { TxState } from "@/lib/alajo/hooks";
import { explorerTx } from "@/lib/alajo/client";
import { ErrorLine } from "@/components/ui/kit";

/** The hash and gas of the last write, or one plain error line. */
export function TxNote({ tx }: { tx: TxState }) {
  if (tx.status === "error") return <ErrorLine message={tx.error} />;
  if (tx.status !== "done" || !tx.hash) return null;
  const url = explorerTx(tx.hash);
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-2">
      <span className="inline-flex items-center gap-1.5 font-bold text-paid">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
        Confirmed
      </span>
      <span className="mono text-ink">{tx.hash.slice(0, 10)}…{tx.hash.slice(-6)}</span>
      {tx.gasUsed != null && <span className="num">{Number(tx.gasUsed).toLocaleString("en-US")} gas</span>}
      {url && <a className="font-bold text-ink underline decoration-orange decoration-2 underline-offset-4" href={url} target="_blank" rel="noreferrer">View on OKLink</a>}
    </p>
  );
}
