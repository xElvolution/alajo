"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Address } from "viem";
import seed from "@alajo/chain/data/local-seed.json";
import type { Wallet } from "./client";
import { IS_LOCAL } from "./network";
import { friendlyError } from "./errors";

type Ctx = {
  wallet: Wallet | null;
  connecting: boolean;
  error: string | null;
  connect: () => Promise<void>;
  disconnect: () => void;
};

const WalletCtx = createContext<Ctx | null>(null);
const KEY = "alajo.wallet";

/**
 * Local fork: the person using the app is one seeded test wallet. Transactions are signed by the fork node
 * (impersonated account), so no key ever exists in the browser.
 * X Layer: an injected wallet (OKX Wallet or any EIP-1193 wallet) on chain 196.
 */
export function WalletProvider({ children }: { children: ReactNode }) {
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const saved = typeof window !== "undefined" ? window.localStorage.getItem(KEY) : null;
    if (saved === "local" && IS_LOCAL) setWallet({ address: seed.user as Address, kind: "local" });
  }, []);

  const connect = useCallback(async () => {
    setError(null);
    setConnecting(true);
    try {
      if (IS_LOCAL) {
        setWallet({ address: seed.user as Address, kind: "local" });
        window.localStorage.setItem(KEY, "local");
        return;
      }
      const eth = (window as unknown as { ethereum?: { request: (a: { method: string; params?: unknown[] }) => Promise<unknown> } }).ethereum;
      if (!eth) throw new Error("no wallet");
      const accounts = (await eth.request({ method: "eth_requestAccounts" })) as string[];
      try {
        await eth.request({ method: "wallet_switchEthereumChain", params: [{ chainId: "0xc4" }] });
      } catch {
        await eth.request({
          method: "wallet_addEthereumChain",
          params: [{ chainId: "0xc4", chainName: "X Layer", nativeCurrency: { name: "OKB", symbol: "OKB", decimals: 18 }, rpcUrls: ["https://rpc.xlayer.tech"], blockExplorerUrls: ["https://www.oklink.com/xlayer"] }],
        });
      }
      setWallet({ address: accounts[0] as Address, kind: "injected" });
      window.localStorage.setItem(KEY, "injected");
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setConnecting(false);
    }
  }, []);

  const disconnect = useCallback(() => {
    setWallet(null);
    window.localStorage.removeItem(KEY);
  }, []);

  const value = useMemo(() => ({ wallet, connecting, error, connect, disconnect }), [wallet, connecting, error, connect, disconnect]);
  return <WalletCtx.Provider value={value}>{children}</WalletCtx.Provider>;
}

export function useWallet(): Ctx {
  const c = useContext(WalletCtx);
  if (!c) throw new Error("useWallet outside WalletProvider");
  return c;
}
