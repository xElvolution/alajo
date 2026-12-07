/**
 * Shared, non-visual facts about Alajo on chain: contract ABIs, the taped-out chip's shape and proof,
 * the TapeOut and token addresses on X Layer, and the local fork deployment. Apps read deployment
 * addresses from their own environment and pass them in; nothing here reads process.env.
 */
import netlist from "./data/alajo.netlist.json";
import proof from "./data/proof.json";
import local from "./data/local.json";
import seed from "./data/local-seed.json";

export { alajoCirclesAbi, erc20Abi, circuitsAbi } from "./abi";

type Hex = `0x${string}`;

/** X Layer mainnet and the third-party contracts Alajo runs against there. */
export const XLAYER = {
  chainId: 196,
  name: "X Layer mainnet",
  rpc: "https://rpc.xlayer.tech",
  explorer: "https://www.oklink.com/xlayer",
  /** TapeOut processor factory (TAP-10). */
  tapeoutFactory: "0x1f09DAeFA827f02CBb40967cc91b259763760761" as Hex,
  /** The TapeOut processor (Circuits contract) the Alajo chip is taped out on. */
  processor: "0xAa13ae45b0B2D52f210Ad7Ef12997113a0ebAF21" as Hex,
  /** Transistors (ERC-1155 components) of that processor. */
  transistors: "0xBdfaCbDdD158EaC441a5C4F721D88C6B242CD39b" as Hex,
  /** USDT0, the token circles are paid in. */
  usdt0: "0x779Ded0c9e1022225f8E0630b35a9b54bE713736" as Hex,
} as const;

/** Limits enforced by AlajoCircles.sol. */
export const RULES = {
  minSeats: 2,
  maxSeats: 8,
  minPeriodSecs: 60,
  maxNameBytes: 48,
  maxFeeBps: 100,
  defaultFeeBps: 50,
} as const;

/** Shape of the taped-out chip (from the exported netlist). */
export const CHIP_INFO = {
  name: netlist.name,
  nIn: netlist.nIn,
  nOut: netlist.nOut,
  nState: netlist.nState,
  nand: netlist.nand,
  latch: netlist.latch,
  bytes: netlist.bytes,
} as const;

export const NETLIST = netlist;
export const PROOF = proof;
export const LOCAL_FORK = local;
export const LOCAL_SEED = seed;

export type MainnetEnv = { circles?: string; chipId?: string; treasury?: string; feeBps?: string; processor?: string };
export type MainnetDeployment = { chainId: 196; circles: Hex; chipId: bigint; treasury: Hex; feeBps: number; processor: Hex; token: Hex; explorer: string };

const isAddr = (v?: string): v is Hex => !!v && /^0x[0-9a-fA-F]{40}$/.test(v);

/** Mainnet deployment from an app's environment, or null while Alajo is not deployed to mainnet. */
export function mainnetDeployment(env: MainnetEnv): MainnetDeployment | null {
  if (!isAddr(env.circles)) return null;
  return {
    chainId: 196,
    circles: env.circles,
    chipId: BigInt(env.chipId || "0"),
    treasury: isAddr(env.treasury) ? env.treasury : "0x0000000000000000000000000000000000000000",
    feeBps: Number(env.feeBps || RULES.defaultFeeBps),
    processor: isAddr(env.processor) ? env.processor : XLAYER.processor,
    token: XLAYER.usdt0,
    explorer: XLAYER.explorer,
  };
}

export const addressUrl = (a: string) => `${XLAYER.explorer}/address/${a}`;
