import type { NextConfig } from "next";

const config: NextConfig = {
  reactStrictMode: true,
  agentRules: false,
  devIndicators: false,
  transpilePackages: ["@alajo/chain"],
  // A hosted build (Vercel sets VERCEL, a self-hosted build sets NEXT_PUBLIC_ALAJO_HOSTED=1) links to the live Alajo sites; a developer machine uses the dev ports.
  env: { NEXT_PUBLIC_ALAJO_HOSTED: process.env.VERCEL || process.env.NEXT_PUBLIC_ALAJO_HOSTED === "1" ? "1" : "0" },
} as NextConfig;

export default config;
