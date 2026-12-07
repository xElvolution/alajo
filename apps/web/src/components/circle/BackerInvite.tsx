"use client";
import { useCallback, useEffect, useState } from "react";
import { isAddress, type Address } from "viem";
import { Button, ErrorLine } from "@/components/ui/kit";
import { TxNote } from "@/components/circle/TxNote";
import { useTx } from "@/lib/alajo/hooks";
import { useWallet } from "@/lib/alajo/wallet";
import { backerNamed, nameBacker } from "@/lib/alajo/client";
import { fmtToken, shortAddr } from "@/lib/alajo/format";

/**
 * Family seats, member side. The member names a backer (one transaction, no money moves), then sends the
 * backer a link. The backer posts the bond from their own wallet and the member holds the seat.
 */
export function BackerInvite({ circleId, bond, seat }: { circleId: bigint; bond: bigint; seat: number }) {
  const { wallet } = useWallet();
  const [named, setNamed] = useState<Address | null | undefined>(undefined);
  const [input, setInput] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    if (!wallet) return;
    try { setNamed(await backerNamed(circleId, wallet.address)); } catch { setNamed(null); }
  }, [wallet, circleId]);
  useEffect(() => { void load(); }, [load]);

  const target = input.trim();
  const name = useCallback(async () => { if (!wallet) throw new Error("no wallet"); return nameBacker(wallet, circleId, target as Address); }, [wallet, circleId, target]);
  const clear = useCallback(async () => { if (!wallet) throw new Error("no wallet"); return nameBacker(wallet, circleId, null); }, [wallet, circleId]);
  const tx = useTx(name);
  const clearTx = useTx(clear);

  if (!wallet) return null;
  const link = typeof window !== "undefined" ? `${window.location.origin}/circle/${circleId}/back?member=${wallet.address}` : "";

  const submit = async () => {
    setErr(null);
    if (!isAddress(target)) return setErr("Enter the backer's X Layer wallet address (0x…).");
    if (target.toLowerCase() === wallet.address.toLowerCase()) return setErr("A backer has to be a different wallet from yours.");
    const r = await tx.run();
    if (r) { setInput(""); await load(); }
  };

  return (
    <div className="border-t border-line p-6 sm:p-8">
      <h3 className="text-[16px] font-bold text-ink">Or have someone back your seat</h3>
      <p className="mt-1.5 text-[14px] leading-relaxed text-ink-2">
        A relative or friend posts the {fmtToken(bond)} USDT0 bond from their own wallet. You hold seat {seat + 1} and collect the pot. If you miss a round, that share comes out of their bond, and what is left goes back to them at the end.
      </p>
      {named ? (
        <div className="mt-4 space-y-3">
          <div className="rounded-[8px] bg-sand p-3.5 text-[14px] text-ink">
            <span className="font-bold">Backer named:</span> <span className="mono">{shortAddr(named)}</span>. Send them this link. Your seat is taken when they post the bond.
          </div>
          <div className="flex items-stretch gap-2">
            <input readOnly value={link} aria-label="Link for your backer" className="field mono min-w-0 flex-1 text-[13px]" onFocus={(e) => e.currentTarget.select()} />
            <Button tone="line" onClick={async () => { try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { /* clipboard blocked */ } }}>{copied ? "Copied" : "Copy"}</Button>
          </div>
          <Button size="sm" tone="line" disabled={clearTx.status === "pending"} onClick={async () => { const r = await clearTx.run(); if (r) await load(); }}>
            {clearTx.status === "pending" ? "Clearing" : "Remove this backer"}
          </Button>
          <TxNote tx={clearTx} />
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          <label className="block">
            <span className="text-[13.5px] font-bold text-ink">Backer&apos;s wallet</span>
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="0x…" spellCheck={false} autoComplete="off" className="field mono mt-2 text-[14px]" />
          </label>
          <ErrorLine message={err} />
          <Button full tone="line" disabled={tx.status === "pending" || !target} onClick={submit}>{tx.status === "pending" ? "Naming backer" : "Name backer"}</Button>
          <TxNote tx={tx} />
        </div>
      )}
    </div>
  );
}
