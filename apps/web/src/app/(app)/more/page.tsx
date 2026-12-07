"use client";
import Link from "next/link";
import { useState } from "react";
import { FEATURES, featureCtx, type Feature } from "@/lib/features";
import { bumpUsage } from "@/lib/usage";
import { useCircles } from "@/lib/alajo/hooks";
import { Icon } from "@/components/ui/icons";
import { Heading } from "@/components/ui/kit";
import { WalletSheet } from "@/components/shell/WalletSheet";

const GROUPS: Feature["group"][] = ["Save", "Your circle", "Learn", "Account"];

/** Products: every Alajo feature, grouped. Ones that need a circle say so instead of linking nowhere. */
export default function More() {
  const { data } = useCircles();
  const ctx = featureCtx(data);
  const [wallet, setWallet] = useState(false);
  const row = "flex w-full items-center gap-4 py-3.5 text-left";
  const body = (f: Feature, on: boolean) => (
    <>
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[11px] ${on ? "bg-sand text-ink" : "bg-sand/60 text-ink-3"}`}><Icon name={f.icon} /></span>
      <span className="min-w-0 flex-1">
        <span className={`block text-[15.5px] font-bold ${on ? "text-ink" : "text-ink-2"}`}>{f.label === "Start" ? "Start a circle" : f.label}</span>
        <span className="mt-0.5 block text-[13.5px] leading-snug text-ink-2">{on ? f.desc : f.needs}</span>
      </span>
      {on && <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-ink-3" aria-hidden><path d="m9 6 6 6-6 6" /></svg>}
    </>
  );
  return (
    <div>
      <Heading as="h1" size="lg" title="Products" lead="Everything you can do in Alajo." />
      <div className="mt-8 grid gap-x-12 gap-y-10 lg:grid-cols-2">
        {GROUPS.map((g) => (
          <section key={g}>
            <h2 className="text-[13.5px] font-bold text-ink-3">{g}</h2>
            <ul className="mt-2 divide-y divide-line border-y border-line">
              {FEATURES.filter((f) => f.group === g).map((f) => {
                const href = f.href(ctx);
                return (
                  <li key={f.id}>
                    {!href ? <div className={row} aria-disabled="true">{body(f, false)}</div>
                      : href === "wallet" ? <button className={row} onClick={() => { bumpUsage(f.id); setWallet(true); }}>{body(f, true)}</button>
                      : f.external ? <a className={row} href={href} onClick={() => bumpUsage(f.id)}>{body(f, true)}</a>
                      : <Link className={row} href={href} onClick={() => bumpUsage(f.id)}>{body(f, true)}</Link>}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      <WalletSheet open={wallet} onClose={() => setWallet(false)} />
    </div>
  );
}
