"use client";
import { use } from "react";
import { CircleProvider } from "@/components/circle/CircleContext";
import { CircleHeader } from "@/components/circle/CircleHeader";

export default function CircleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const n = /^\d+$/.test(id) ? BigInt(id) : 0n;
  return (
    <CircleProvider id={n}>
      <CircleHeader />
      {children}
    </CircleProvider>
  );
}
