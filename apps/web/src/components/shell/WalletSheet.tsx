"use client";
import { useState } from "react";
import { useWallet } from "@/lib/alajo/wallet";
import { useTokenBalance } from "@/lib/alajo/hooks";
import { fmtToken, shortAddr } from "@/lib/alajo/format";
import { IS_LOCAL } from "@/lib/alajo/network";
import { faucet } from "@/lib/alajo/local";
import { Button, DataNote, Item, Sheet } from "@/components/ui/kit";

/** Wallet details, test funds on the local fork, and disconnect. Opened from the header and from Home. */
export function WalletSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { wallet, connect, connecting, disconnect, error } = useWallet();
  const bal = useTokenBalance();
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  return (
    <Sheet open={open} onClose={onClose} title="Your wallet">
      {wallet ? (
        <>
          <div className="divide-y divide-line">
            <Item label="Address" value={
              <button className="mono underline decoration-line-2 underline-offset-4" onClick={async () => { await navigator.clipboard?.writeText(wallet.address); setCopied(true); setTimeout(() => setCopied(false), 1400); }}>
                {copied ? "Copied" : shortAddr(wallet.address)}
              </button>} />
            <Item label="USDT0 balance" value={bal.data != null ? fmtToken(bal.data) : "…"} strong />
            <Item label="Kind" value={wallet.kind === "local" ? "Test wallet on this machine" : "Browser wallet"} />
          </div>
          <DataNote className="mt-3" />
          {error && <p className="mt-3 text-[14px] text-missed">{error}</p>}
          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            {IS_LOCAL && (
              <Button tone="ink" full disabled={busy} onClick={async () => { setBusy(true); try { await faucet(); await bal.refresh(); } finally { setBusy(false); } }}>
                {busy ? "Sending" : "Add 200 test USDT0"}
              </Button>
            )}
            <Button tone="line" full onClick={() => { disconnect(); onClose(); }}>Disconnect</Button>
          </div>
        </>
      ) : (
        <>
          <p className="text-[15px] text-ink-2">{IS_LOCAL ? "Use the test wallet on this machine to walk the whole loop with test USDT0." : "Connect OKX Wallet or any wallet on X Layer."}</p>
          {error && <p className="mt-3 text-[14px] text-missed">{error}</p>}
          <Button full className="mt-5" onClick={connect} disabled={connecting}>{connecting ? "Connecting" : IS_LOCAL ? "Use test wallet" : "Connect wallet"}</Button>
        </>
      )}
    </Sheet>
  );
}
