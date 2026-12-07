"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { FEATURES, type Feature, type FeatureCtx } from "@/lib/features";
import { bumpUsage, readUsage } from "@/lib/usage";
import { Icon } from "@/components/ui/icons";
import { WalletSheet } from "@/components/shell/WalletSheet";

/** Seven available features, most used first (default order breaks ties), and More as the last tile. */
export function QuickGrid({ ctx }: { ctx: FeatureCtx }) {
  const [usage, setUsage] = useState<Record<string, number>>({});
  const [wallet, setWallet] = useState(false);
  useEffect(() => setUsage(readUsage()), []);
  const tiles = useMemo(() => {
    const avail = FEATURES.map((f, i) => ({ f, i, href: f.href(ctx) })).filter((x) => x.href);
    avail.sort((a, b) => (usage[b.f.id] ?? 0) - (usage[a.f.id] ?? 0) || a.i - b.i);
    return avail.slice(0, 7);
  }, [ctx, usage]);
  const tap = (f: Feature) => { bumpUsage(f.id); setUsage(readUsage()); };
  const cell = "group flex flex-col items-center gap-2 rounded-[12px] px-1 py-3 text-center transition-colors hover:bg-sand focus-visible:bg-sand";
  const art = (name: Parameters<typeof Icon>[0]["name"], hot?: boolean) => (
    <span className={`flex h-12 w-12 items-center justify-center rounded-[12px] transition-transform duration-200 group-active:scale-95 ${hot ? "bg-wash text-ember" : "bg-sand text-ink group-hover:bg-card"}`}><Icon name={name} /></span>
  );
  return (
    <nav aria-label="Quick actions">
      <ul className="grid grid-cols-4 gap-1 sm:gap-2 lg:grid-cols-8">
        {tiles.map(({ f, href }, i) => (
          <motion.li key={f.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03, duration: 0.3 }}>
            {href === "wallet" ? (
              <button className={`${cell} w-full`} onClick={() => { tap(f); setWallet(true); }}>{art(f.icon)}<span className="text-[12.5px] font-bold leading-tight text-ink">{f.label}</span></button>
            ) : f.external ? (
              <a className={cell} href={href!} onClick={() => tap(f)}>{art(f.icon)}<span className="text-[12.5px] font-bold leading-tight text-ink">{f.label}</span></a>
            ) : (
              <Link className={cell} href={href!} onClick={() => tap(f)}>{art(f.icon, f.id === "pay")}<span className="text-[12.5px] font-bold leading-tight text-ink">{f.label}</span></Link>
            )}
          </motion.li>
        ))}
        <motion.li layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.21, duration: 0.3 }}>
          <Link className={cell} href="/more">{art("more")}<span className="text-[12.5px] font-bold leading-tight text-ink">More</span></Link>
        </motion.li>
      </ul>
      <WalletSheet open={wallet} onClose={() => setWallet(false)} />
    </nav>
  );
}
