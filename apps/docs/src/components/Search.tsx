"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { PAGES, pageHref } from "@/content/registry";

type Hit = { href: string; title: string; page: string; score: number };

/** Search over page titles, section titles, descriptions and key terms. Opens with / or Ctrl+K. */
export function Search() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !(e.target instanceof HTMLInputElement))) { e.preventDefault(); setOpen(true); }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);
  useEffect(() => { if (open) { setQ(""); setTimeout(() => input.current?.focus(), 10); } }, [open]);
  const hits = useMemo<Hit[]>(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return PAGES.map((p) => ({ href: pageHref(p), title: p.title, page: p.description, score: 0 }));
    const out: Hit[] = [];
    for (const p of PAGES) {
      const hay = `${p.title} ${p.description} ${p.terms} ${p.sections.map((s) => s.title).join(" ")}`.toLowerCase();
      if (words.every((w) => hay.includes(w))) out.push({ href: pageHref(p), title: p.title, page: p.description, score: words.some((w) => p.title.toLowerCase().includes(w)) ? 3 : 1 });
      for (const s of p.sections) {
        const t = `${s.title} ${p.title}`.toLowerCase();
        if (words.every((w) => t.includes(w))) out.push({ href: `${pageHref(p)}#${s.id}`, title: s.title, page: p.title, score: 2 });
      }
    }
    return out.sort((a, b) => b.score - a.score).slice(0, 12);
  }, [q]);
  return (
    <>
      <button onClick={() => setOpen(true)} className="flex h-8 items-center gap-2 rounded-[7px] border border-rule-2 bg-panel px-2.5 text-[13.5px] text-text-3 transition-colors hover:border-text-3 hover:text-text-2 sm:w-[220px]" aria-label="Search the docs">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></svg>
        <span className="hidden sm:inline">Search</span>
        <kbd className="ml-auto hidden rounded border border-rule-2 px-1.5 font-mono text-[11px] text-text-3 sm:inline">Ctrl K</kbd>
      </button>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-start justify-center px-4 pt-[10vh]" role="dialog" aria-modal="true" aria-label="Search">
          <button aria-label="Close search" className="absolute inset-0 bg-black/65" onClick={() => setOpen(false)} />
          <div className="relative w-full max-w-[560px] overflow-hidden rounded-[12px] border border-rule-2 bg-panel shadow-2xl">
            <div className="flex items-center gap-3 border-b border-rule px-4">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="text-text-3" aria-hidden><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></svg>
              <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search bond, payout, chip, address" aria-label="Search query"
                className="h-12 w-full bg-transparent text-[15px] text-text outline-none placeholder:text-text-3" />
              <button onClick={() => setOpen(false)} className="rounded border border-rule-2 px-1.5 font-mono text-[11px] text-text-3">Esc</button>
            </div>
            <ul className="max-h-[60vh] overflow-y-auto p-2">
              {hits.length === 0 && <li className="px-3 py-6 text-center text-[14px] text-text-3">No results for &ldquo;{q}&rdquo;</li>}
              {hits.map((h) => (
                <li key={h.href}>
                  <Link href={h.href} onClick={() => setOpen(false)} className="block rounded-[8px] px-3 py-2.5 hover:bg-panel-2 focus-visible:bg-panel-2">
                    <span className="block text-[14.5px] font-medium text-text">{h.title}</span>
                    <span className="mt-0.5 block text-[13px] text-text-3">{h.page}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
