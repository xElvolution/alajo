"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AlajoLogo } from "./Logo";
import { ThemeSwitch } from "./ThemeSwitch";
import { APP_URL, DOCS_URL } from "@/lib/links";

const LINKS = [
  { href: "/#how", label: "How it works" },
  { href: "/#chip", label: "The chip" },
  { href: "/#fees", label: "Fees" },
  { href: "/#faq", label: "FAQ" },
  { href: "/team", label: "Team" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; }, [open]);
  return (
    <header className={`sticky top-0 z-50 border-b transition-colors ${scrolled || open ? "border-line bg-paper/95 backdrop-blur" : "border-transparent bg-paper"}`}>
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-3 px-5 sm:px-8">
        <Link href="/" aria-label="Alajo home" onClick={() => setOpen(false)}><AlajoLogo size={28} /></Link>
        <nav aria-label="Site" className="hidden items-center gap-7 lg:flex">
          {LINKS.map((l) => <Link key={l.href} href={l.href} className="text-[14.5px] font-semibold text-ink-2 transition-colors hover:text-ink">{l.label}</Link>)}
          <a href={DOCS_URL} className="text-[14.5px] font-semibold text-ink-2 transition-colors hover:text-ink">Docs</a>
        </nav>
        <div className="flex items-center gap-2.5">
          <ThemeSwitch className="hidden sm:inline-flex" />
          <a href={APP_URL + "/app"} className="btn btn-ink btn-sm">Open app</a>
          <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? "Close menu" : "Open menu"} className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-line-2 text-ink lg:hidden">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">{open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}</svg>
          </button>
        </div>
      </div>
      {open && (
        <div className="h-[calc(100dvh-64px)] overflow-y-auto border-t border-line bg-paper px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4 sm:px-8 lg:hidden">
          <nav aria-label="Site menu" className="flex flex-col divide-y divide-line">
            {LINKS.map((l) => <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="py-4 text-[18px] font-bold text-ink">{l.label}</Link>)}
            <a href={DOCS_URL} className="py-4 text-[18px] font-bold text-ink">Docs</a>
          </nav>
          <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-5">
            <span className="text-[14px] font-semibold text-ink-2">Theme</span>
            <ThemeSwitch />
          </div>
        </div>
      )}
    </header>
  );
}
