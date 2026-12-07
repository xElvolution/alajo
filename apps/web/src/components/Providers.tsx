"use client";
import type { ReactNode } from "react";
import { MotionConfig } from "framer-motion";
import { WalletProvider } from "@/lib/alajo/wallet";
import { ThemeSync } from "@/components/shell/ThemeSwitch";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeSync />
      <WalletProvider>{children}</WalletProvider>
    </MotionConfig>
  );
}
