"use client";
import type { ReactNode } from "react";
import { motion } from "framer-motion";

const EASE = [0.25, 1, 0.3, 1] as const;

/** Fades content up once as it enters the viewport. Reduced motion shows it in place (MotionConfig "user"). */
export function Reveal({ children, delay = 0, className = "", as = "div" }: { children: ReactNode; delay?: number; className?: string; as?: "div" | "li" | "section" }) {
  const M = as === "li" ? motion.li : as === "section" ? motion.section : motion.div;
  return (
    <M className={className} initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.55, delay, ease: EASE }}>
      {children}
    </M>
  );
}
