"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { PAGES, pageHref, type DocPage as Page } from "@/content/registry";

/** On this page: highlights the section in view. */
function Toc({ page }: { page: Page }) {
  const [active, setActive] = useState<string | null>(page.sections[0]?.id ?? null);
  useEffect(() => {
    const els = page.sections.map((s) => document.getElementById(s.id)).filter((e): e is HTMLElement => !!e);
    if (!els.length) return;
    const io = new IntersectionObserver((entries) => {
      const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (vis[0]) setActive(vis[0].target.id);
    }, { rootMargin: "-80px 0px -65% 0px" });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [page]);
  if (!page.sections.length) return null;
  return (
    <nav aria-label="On this page" className="text-[13.5px]">
      <div className="mb-3 font-semibold text-text">On this page</div>
      <ul className="flex flex-col gap-1.5 border-l border-rule">
        {page.sections.map((s) => (
          <li key={s.id}>
            <a href={`#${s.id}`} className={`-ml-px block border-l py-0.5 pl-3 leading-snug transition-colors ${active === s.id ? "border-link text-text" : "border-transparent text-text-3 hover:text-text-2"}`}>{s.title}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function DocPage({ page, children }: { page: Page; children: React.ReactNode }) {
  const i = PAGES.indexOf(page);
  const prev = PAGES[i - 1], next = PAGES[i + 1];
  return (
    <div className="flex gap-10 xl:gap-14">
      <article className="min-w-0 flex-1 py-8 sm:py-12 lg:pl-10 xl:pl-14">
        <div className="text-[13px] font-medium text-text-3">{page.group}</div>
        <h1 className="mt-2 text-[30px] font-semibold leading-[1.15] tracking-[-0.02em] text-text sm:text-[38px]">{page.title}</h1>
        <p className="mt-3 max-w-[64ch] text-[17px] leading-relaxed text-text-2">{page.description}</p>
        {page.sections.length > 0 && (
          <details className="mt-6 rounded-[10px] border border-rule bg-panel px-4 py-2.5 xl:hidden">
            <summary className="cursor-pointer text-[14px] font-medium text-text">On this page</summary>
            <ul className="mt-2 flex flex-col gap-1.5 pb-1 text-[14px]">
              {page.sections.map((s) => <li key={s.id}><a href={`#${s.id}`} className="text-text-2 hover:text-text">{s.title}</a></li>)}
            </ul>
          </details>
        )}
        <div className="prose-docs mt-4">{children}</div>
        <div className="mt-16 grid gap-3 border-t border-rule pt-6 sm:grid-cols-2">
          {prev ? (
            <Link href={pageHref(prev)} className="rounded-[10px] border border-rule px-4 py-3 transition-colors hover:border-rule-2 hover:bg-panel">
              <span className="block text-[12.5px] text-text-3">Previous</span><span className="block text-[15px] font-medium text-text">{prev.title}</span>
            </Link>
          ) : <span className="hidden sm:block" />}
          {next && (
            <Link href={pageHref(next)} className="rounded-[10px] border border-rule px-4 py-3 text-right transition-colors hover:border-rule-2 hover:bg-panel">
              <span className="block text-[12.5px] text-text-3">Next</span><span className="block text-[15px] font-medium text-text">{next.title}</span>
            </Link>
          )}
        </div>
      </article>
      <aside className="sticky top-14 hidden h-[calc(100dvh-56px)] w-[220px] shrink-0 overflow-y-auto py-12 xl:block no-scrollbar">
        <Toc page={page} />
      </aside>
    </div>
  );
}
