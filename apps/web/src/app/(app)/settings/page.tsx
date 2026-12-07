"use client";
import { useState } from "react";
import Link from "next/link";
import { useWallet } from "@/lib/alajo/wallet";
import { shortAddr } from "@/lib/alajo/format";
import { DEPLOYMENT, PRELAUNCH } from "@/lib/alajo/network";
import { DOCS_URL } from "@/lib/links";
import { Button, DataNote, Heading, Item } from "@/components/ui/kit";
import { ThemeSwitch } from "@/components/shell/ThemeSwitch";
import { WalletSheet } from "@/components/shell/WalletSheet";

export default function Settings() {
  const { wallet } = useWallet();
  const [open, setOpen] = useState(false);
  return (
    <div className="max-w-[640px]">
      <Heading as="h1" size="lg" title="Settings" />
      <section className="mt-8">
        <h2 className="text-[17px] font-extrabold text-ink">Appearance</h2>
        <p className="mt-1 text-[14px] text-ink-2">System follows your device. Saved on this device.</p>
        <ThemeSwitch full className="mt-4" />
      </section>
      <section className="mt-10">
        <h2 className="text-[17px] font-extrabold text-ink">Wallet</h2>
        <div className="mt-2 divide-y divide-line border-y border-line">
          <Item label="Wallet" value={wallet ? <span className="mono">{shortAddr(wallet.address)}</span> : "Not connected"} />
          <Item label="Network" value={DEPLOYMENT?.label ?? (PRELAUNCH ? "X Layer, not live yet" : "X Layer")} />
        </div>
        <DataNote className="mt-3" />
        <Button tone="line" className="mt-4" onClick={() => setOpen(true)}>{wallet ? "Open wallet" : "Connect"}</Button>
      </section>
      <section className="mt-10">
        <h2 className="text-[17px] font-extrabold text-ink">Help</h2>
        <div className="mt-2 divide-y divide-line border-y border-line">
          <Link href="/onboarding" className="flex items-center justify-between py-3.5 text-[15px] font-bold text-ink">How a circle works<span aria-hidden className="text-ink-3">→</span></Link>
          <a href={DOCS_URL} className="flex items-center justify-between py-3.5 text-[15px] font-bold text-ink">Documentation<span aria-hidden className="text-ink-3">→</span></a>
        </div>
      </section>
      <WalletSheet open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
