"use client";
import { createContext, useContext, type ReactNode } from "react";
import { useActivity, useChainNow, useCircle } from "@/lib/alajo/hooks";
import type { ActivityItem, CircleView } from "@/lib/alajo/client";

type Ctx = {
  id: bigint;
  circle: CircleView | null;
  loading: boolean;
  error: string | null;
  activity: ActivityItem[] | null;
  now: number | null;
  refresh: () => Promise<void>;
};
const C = createContext<Ctx | null>(null);

/** One poller per circle page tree, shared by every tab. */
export function CircleProvider({ id, children }: { id: bigint; children: ReactNode }) {
  const c = useCircle(id);
  const a = useActivity(id);
  const now = useChainNow();
  const refresh = async () => { await Promise.all([c.refresh(), a.refresh()]); };
  return <C.Provider value={{ id, circle: c.data, loading: c.loading, error: c.error, activity: a.data, now, refresh }}>{children}</C.Provider>;
}

export function useCircleCtx() {
  const v = useContext(C);
  if (!v) throw new Error("useCircleCtx outside CircleProvider");
  return v;
}
