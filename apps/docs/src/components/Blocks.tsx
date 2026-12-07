import type { ReactNode } from "react";
import { CopyButton } from "./Copy";

/** Code block with a language label and a copy button. */
export function Code({ children, lang = "text", title }: { children: string; lang?: string; title?: string }) {
  return (
    <div className="mt-5 overflow-hidden rounded-[10px] border border-rule bg-panel">
      <div className="flex items-center justify-between gap-3 border-b border-rule px-3.5 py-1.5">
        <span className="font-mono text-[12px] text-text-3">{title ?? lang}</span>
        <CopyButton text={children} />
      </div>
      <pre className="overflow-x-auto px-4 py-3.5 font-mono text-[13px] leading-[1.65] text-[var(--code)]"><code>{children}</code></pre>
    </div>
  );
}

/** One contract address: name, value (or an honest "not deployed yet"), copy and explorer link. */
export function Address({ name, value, note, href }: { name: string; value: string | null; note?: ReactNode; href?: string }) {
  return (
    <div className="flex flex-col gap-2 border-b border-rule py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
      <div className="min-w-0">
        <div className="text-[15px] font-semibold text-text">{name}</div>
        {note && <div className="mt-0.5 text-[13.5px] leading-snug text-text-3">{note}</div>}
      </div>
      {value ? (
        <div className="flex min-w-0 flex-wrap items-center gap-2 sm:justify-end">
          <code className="min-w-0 break-all font-mono text-[13px] text-[var(--code)]">{value}</code>
          <CopyButton text={value} />
          {href && <a href={href} target="_blank" rel="noreferrer" className="inline-flex h-7 items-center rounded-[6px] border border-rule-2 px-2 text-[12.5px] font-medium text-link hover:border-link">Explorer</a>}
        </div>
      ) : (
        <span className="inline-flex h-7 w-fit items-center rounded-[6px] border border-dashed border-rule-2 px-2.5 text-[12.5px] font-medium text-warn">Not deployed yet</span>
      )}
    </div>
  );
}

export function Note({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warn" }) {
  return (
    <div className={`mt-5 rounded-[10px] border px-4 py-3 text-[14.5px] leading-relaxed ${tone === "warn" ? "border-warn/30 bg-warn/[0.06] text-text-2" : "border-link/25 bg-link/[0.05] text-text-2"}`}>
      {children}
    </div>
  );
}

/** Table that scrolls sideways on narrow screens instead of overflowing the page. */
export function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="mt-5 overflow-x-auto">
      <table className="sm:min-w-[480px]">
        <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
