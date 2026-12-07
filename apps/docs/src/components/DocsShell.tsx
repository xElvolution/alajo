"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { GROUPS, PAGES, pageHref } from "@/content/registry";
import { Search } from "./Search";
import { APP_URL, SITE_URL } from "@/lib/links";

function Mark() {
  return (
    <svg width="22" height="22" viewBox="0 0 32 32" aria-hidden>
      {Array.from({ length: 8 }, (_, i) => {
        const a0 = ((i * 45 - 90 + 4.5) * Math.PI) / 180, a1 = (((i + 1) * 45 - 90 - 4.5) * Math.PI) / 180;
        const p = (r: number, a: number) => `${(16 + r * Math.cos(a)).toFixed(2)} ${(16 + r * Math.sin(a)).toFixed(2)}`;
        return <path key={i} d={`M ${p(15, a0)} A 15 15 0 0 1 ${p(15, a1)} L ${p(11.5, a1)} A 11.5 11.5 0 0 0 ${p(11.5, a0)} Z`} fill="#e7eaee" />;
      })}
      <circle cx="16" cy="16" r="6.5" fill="#ff7a2f" />
    </svg>
  );
}

function Nav({ onPick }: { onPick?: () => void }) {
  const path = usePathname();
  return (
    <nav aria-label="Documentation">
      {GROUPS.map((g) => (
        <div key={g} className="mb-7">
          <div className="mb-2 px-2 text-[12.5px] font-semibold text-text-3">{g}</div>
          <ul className="flex flex-col gap-0.5">
            {PAGES.filter((p) => p.group === g).map((p) => {
              const href = pageHref(p);
              const on = path === href;
              return (
                <li key={p.slug}>
                  <Link href={href} onClick={onPick} aria-current={on ? "page" : undefined}
                    className={`block rounded-[7px] px-2 py-1.5 text-[14.5px] transition-colors ${on ? "bg-panel-2 font-medium text-text" : "text-text-2 hover:bg-panel hover:text-text"}`}>
                    {p.title}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function DocsShell({ children }: { children: ReactNode }) {
  const [drawer, setDrawer] = useState(false);
  const path = usePathname();
  useEffect(() => setDrawer(false), [path]);
  useEffect(() => { document.body.style.overflow = drawer ? "hidden" : ""; }, [drawer]);
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 border-b border-rule bg-bg/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-3 px-4 sm:px-6">
          <button onClick={() => setDrawer(true)} aria-label="Open navigation" className="-ml-1 flex h-9 w-9 items-center justify-center rounded-[7px] text-text-2 hover:bg-panel lg:hidden">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
          </button>
          <Link href="/" className="flex items-center gap-2.5">
            <Mark />
            <span className="text-[15px] font-semibold tracking-[-0.01em] text-text">Alajo <span className="font-normal text-text-3">Docs</span></span>
          </Link>
          <div className="ml-auto flex items-center gap-2 sm:gap-4">
            <Search />
            <a href={SITE_URL} className="hidden text-[14px] text-text-2 hover:text-text md:inline">Site</a>
            <a href={APP_URL + "/app"} className="hidden h-8 items-center rounded-[7px] border border-rule-2 px-3 text-[13.5px] font-medium text-text hover:border-text-3 sm:inline-flex">Open app</a>
          </div>
        </div>
      </header>
      <div className="mx-auto flex max-w-[1400px] px-4 sm:px-6">
        <aside className="sticky top-14 hidden h-[calc(100dvh-56px)] w-[248px] shrink-0 overflow-y-auto border-r border-rule py-8 pr-4 lg:block no-scrollbar">
          <Nav />
        </aside>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <button aria-label="Close navigation" className="absolute inset-0 bg-black/60" onClick={() => setDrawer(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[min(300px,85vw)] flex-col border-r border-rule bg-bg">
            <div className="flex h-14 items-center justify-between border-b border-rule px-4">
              <span className="flex items-center gap-2.5"><Mark /><span className="text-[15px] font-semibold text-text">Alajo <span className="font-normal text-text-3">Docs</span></span></span>
              <button onClick={() => setDrawer(false)} aria-label="Close navigation" className="flex h-9 w-9 items-center justify-center rounded-[7px] text-text-2 hover:bg-panel">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              <Nav onPick={() => setDrawer(false)} />
              <div className="mt-2 flex flex-col gap-1 border-t border-rule px-2 pt-5 text-[14.5px]">
                <a href={APP_URL + "/app"} className="py-1.5 text-text-2 hover:text-text">Open the app</a>
                <a href={SITE_URL} className="py-1.5 text-text-2 hover:text-text">alajo site</a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
