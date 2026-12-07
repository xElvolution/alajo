import { mainnetDeployment } from "@alajo/chain";

/** Alajo's own mainnet contracts, from this deployment's environment. Null until they exist. */
export const DEPLOYED = mainnetDeployment({
  circles: process.env.NEXT_PUBLIC_ALAJO_CIRCLES,
  chipId: process.env.NEXT_PUBLIC_ALAJO_CHIP_ID,
  treasury: process.env.NEXT_PUBLIC_ALAJO_TREASURY,
  feeBps: process.env.NEXT_PUBLIC_ALAJO_FEE_BPS,
  processor: process.env.NEXT_PUBLIC_ALAJO_CPU,
});
