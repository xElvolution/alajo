"use client";
import type { ReactNode } from "react";
import { MotionConfig } from "framer-motion";
import { WalletProvider } from "@/lib/alajo/wallet";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <WalletProvider>{children}</WalletProvider>
    </MotionConfig>
  );
}
