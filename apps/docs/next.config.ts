import type { NextConfig } from "next";

const config: NextConfig = {
  reactStrictMode: true,
  agentRules: false,
  devIndicators: false,
  transpilePackages: ["@alajo/chain"],
  // A hosted build (Vercel sets VERCEL) links to the live Alajo sites; a developer machine uses the dev ports.
  env: { NEXT_PUBLIC_ALAJO_HOSTED: process.env.VERCEL ? "1" : "0" },
} as NextConfig;

export default config;
