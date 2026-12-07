import type { Address } from "viem";
import local from "@alajo/chain/data/local.json";

/**
 * Where the app runs.
 *  local  : a local fork of X Layer mainnet (anvil, chain 196). Real TapeOut processor bytecode and the real
 *           USDT0 contract, but balances and circles exist only on this machine. Always labelled in the UI.
 *  xlayer : X Layer mainnet. Filled from NEXT_PUBLIC_ALAJO_CIRCLES / _CHIP_ID / _TREASURY after ops/deploy-mainnet.sh
 *           (values are in contracts/deployments/xlayer.json). Null until then.
 */
export type NetworkId = "local" | "xlayer";

const requested = process.env.NEXT_PUBLIC_ALAJO_NETWORK;
export const NETWORK: NetworkId = requested === "xlayer" || requested === "local" ? requested : process.env.NEXT_PUBLIC_ALAJO_HOSTED === "1" ? "xlayer" : "local";

export type Deployment = {
  chainId: number;
  circles: Address;
  cpu: Address;
  chipId: bigint;
  treasury: Address;
  feeBps: number;
  token: Address;
  explorer: string;
  label: string;
  short: string;
  /** Plain line shown next to every number that does not come from mainnet. */
  dataNote: string | null;
};

const USDT0: Address = "0x779Ded0c9e1022225f8E0630b35a9b54bE713736";

const deployments: Record<NetworkId, Deployment | null> = {
  local: {
    chainId: local.chainId,
    circles: local.circles as Address,
    cpu: local.cpu as Address,
    chipId: BigInt(local.chipId),
    treasury: local.treasury as Address,
    feeBps: local.feeBps,
    token: USDT0,
    explorer: "https://www.oklink.com/xlayer",
    label: "Local X Layer fork",
    short: "Local fork",
    dataNote: "Local fork of X Layer. Balances are test funds on this machine.",
  },
  xlayer: process.env.NEXT_PUBLIC_ALAJO_CIRCLES
    ? {
        chainId: 196,
        circles: process.env.NEXT_PUBLIC_ALAJO_CIRCLES as Address,
        cpu: (process.env.NEXT_PUBLIC_ALAJO_CPU || "0xAa13ae45b0B2D52f210Ad7Ef12997113a0ebAF21") as Address,
        chipId: BigInt(process.env.NEXT_PUBLIC_ALAJO_CHIP_ID || "0"),
        treasury: (process.env.NEXT_PUBLIC_ALAJO_TREASURY || "0x0000000000000000000000000000000000000000") as Address,
        feeBps: Number(process.env.NEXT_PUBLIC_ALAJO_FEE_BPS || 50),
        token: USDT0,
        explorer: "https://www.oklink.com/xlayer",
        label: "X Layer mainnet",
        short: "X Layer",
        dataNote: null,
      }
    : null,
};

export const DEPLOYMENT = deployments[NETWORK];
export const IS_LOCAL = NETWORK === "local";
/** True while no Alajo contract is configured for the chosen network: the app opens, shows how it works and says plainly that circles are not live yet. */
export const PRELAUNCH = DEPLOYMENT === null;
/** Label for the wallet button: the test wallet on a local fork, a real wallet everywhere else. */
export const WALLET_CTA = IS_LOCAL ? "Use test wallet" : "Connect wallet";

/** Browser side RPC. Always goes through our own route so provider errors never reach the UI. */
export const RPC_PATH = "/api/rpc";
