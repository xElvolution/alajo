"use client";
import { useState } from "react";
import { useWallet } from "@/lib/alajo/wallet";
import { useTokenBalance } from "@/lib/alajo/hooks";
import { fmtToken, shortAddr } from "@/lib/alajo/format";
import { IS_LOCAL } from "@/lib/alajo/network";
import { Button } from "@/components/ui/kit";
import { WalletSheet } from "./WalletSheet";

export function WalletButton() {
  const { wallet, connect, connecting } = useWallet();
  const bal = useTokenBalance();
  const [open, setOpen] = useState(false);
  if (!wallet) {
    return <Button size="sm" tone="ink" onClick={connect} disabled={connecting}>{connecting ? "Connecting" : IS_LOCAL ? "Use test wallet" : "Connect wallet"}</Button>;
  }
  return (
    <>
      <button onClick={() => setOpen(true)} className="flex h-10 items-center gap-2 rounded-[8px] border-[1.5px] border-line-2 bg-card px-3 text-[14px] font-bold text-ink transition-colors hover:border-ink">
        <span className="num">{bal.data != null ? fmtToken(bal.data) : shortAddr(wallet.address)}</span>
        {bal.data != null && <span className="text-[12.5px] font-semibold text-ink-3">USDT0</span>}
      </button>
      <WalletSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}
