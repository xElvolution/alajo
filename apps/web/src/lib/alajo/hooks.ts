"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Hex } from "viem";
import { activity, chainNow, listCircles, readCircle, tokenBalance, type ActivityItem, type CircleView } from "./client";
import { friendlyError } from "./errors";
import { useWallet } from "./wallet";

type Loadable<T> = { data: T | null; loading: boolean; error: string | null; refresh: () => Promise<void> };

function usePoll<T>(fn: (() => Promise<T>) | null, deps: unknown[], everyMs = 6000): Loadable<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(!!fn);
  const [error, setError] = useState<string | null>(null);
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const seq = useRef(0);
  const refresh = useCallback(async () => {
    const f = fnRef.current;
    if (!f) return;
    const mine = ++seq.current;
    try {
      const v = await f();
      if (mine !== seq.current) return; // a newer request (for example after the wallet loaded) wins
      setData(v);
      setError(null);
    } catch (e) {
      if (mine === seq.current) setError(friendlyError(e));
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, []);
  useEffect(() => {
    if (!fn) { setLoading(false); return; }
    setLoading(true);
    refresh();
    const t = setInterval(refresh, everyMs);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { data, loading, error, refresh };
}

/** One circle, seen from the connected wallet. Polls every 6 s. */
export function useCircle(id: bigint | null) {
  const { wallet } = useWallet();
  return usePoll<CircleView>(id ? () => readCircle(id, wallet?.address) : null, [id?.toString(), wallet?.address]);
}

/** All circles, seen from the connected wallet. */
export function useCircles() {
  const { wallet } = useWallet();
  return usePoll<CircleView[]>(() => listCircles(wallet?.address), [wallet?.address], 8000);
}

/** The circles the connected wallet has a seat in. */
export function useMyCircles() {
  const all = useCircles();
  return { ...all, data: all.data ? all.data.filter((c) => c.me) : null };
}

export function useActivity(id: bigint | null) {
  return usePoll<ActivityItem[]>(id ? () => activity(id) : null, [id?.toString()], 8000);
}

export function useTokenBalance() {
  const { wallet } = useWallet();
  return usePoll<bigint>(wallet ? () => tokenBalance(wallet.address) : null, [wallet?.address], 8000);
}

/** Chain clock, ticking every second between polls. Use it for round countdowns. */
export function useChainNow() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    let base = 0, at = 0, alive = true;
    const sync = async () => { try { base = await chainNow(); at = Date.now(); if (alive) setNow(base); } catch { /* keep last */ } };
    sync();
    const s = setInterval(sync, 15000);
    const t = setInterval(() => { if (base) setNow(base + Math.floor((Date.now() - at) / 1000)); }, 1000);
    return () => { alive = false; clearInterval(s); clearInterval(t); };
  }, []);
  return now;
}

export type TxState = { status: "idle" | "pending" | "done" | "error"; hash: Hex | null; gasUsed: bigint | null; error: string | null };

/** Wraps a write: tracks pending state and turns any failure into one plain line. */
export function useTx<A extends unknown[]>(fn: (...a: A) => Promise<{ hash: Hex; gasUsed: bigint }>) {
  const [s, setS] = useState<TxState>({ status: "idle", hash: null, gasUsed: null, error: null });
  const run = useCallback(async (...a: A) => {
    setS({ status: "pending", hash: null, gasUsed: null, error: null });
    try {
      const r = await fn(...a);
      setS({ status: "done", hash: r.hash, gasUsed: r.gasUsed, error: null });
      return r;
    } catch (e) {
      setS({ status: "error", hash: null, gasUsed: null, error: friendlyError(e) });
      return null;
    }
  }, [fn]);
  const reset = useCallback(() => setS({ status: "idle", hash: null, gasUsed: null, error: null }), []);
  return { ...s, run, reset };
}
