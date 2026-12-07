import type { NextConfig } from "next";

const config: NextConfig = {
  reactStrictMode: true,
  agentRules: false,
  devIndicators: false,
  transpilePackages: ["@alajo/chain"],
  // A hosted build (Vercel sets VERCEL) is X Layer mainnet unless told otherwise; a developer machine is the local fork.
  env: { NEXT_PUBLIC_ALAJO_HOSTED: process.env.VERCEL ? "1" : "0" },
} as NextConfig;

export default config;
