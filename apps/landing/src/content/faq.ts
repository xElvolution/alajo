/** Landing FAQ. Every answer describes what the contract and the app do today. */
export const FAQ: { q: string; a: string }[] = [
  { q: "What is ajo?", a: "Ajo (also esusu, chama, tontine) is a rotating savings circle. A group pays the same amount every round, and each round one member takes the whole pot, until everyone has had a turn." },
  { q: "Who holds the money?", a: "The AlajoCircles contract on X Layer. It has no owner and no withdraw function for anyone but the member a payout or bond belongs to. It moves money only when the chip says so." },
  { q: "What happens if someone does not pay?", a: "Once the round is due, anyone can close it. The chip marks unpaid seats: their share is taken from their bond, the pot goes out in full, and those seats move behind every seat that has not missed." },
  { q: "Who decides the payout order?", a: "Seat order, locked as seats fill. The chip pays the lowest seat that has not collected and has not missed. Seats that missed collect after everyone else." },
  { q: "Can Alajo change the rules or freeze my circle?", a: "No. The rules are a circuit taped out on TapeOut, which cannot be edited, and the contract's processor, chip, fee and treasury are fixed at deployment. There is no pause switch." },
  { q: "What does it cost?", a: "0.5% of each pot, taken at payout. The contract refuses any fee above 1%. You also pay a small amount of OKB as network gas on X Layer." },
  { q: "Which wallet and token do I need?", a: "Any wallet that works on X Layer, such as OKX Wallet, with USDT0 for contributions and a little OKB for gas." },
  { q: "Is it live?", a: "The contracts are written, tested and proven, and the mainnet deployment is the next step. Until then the app runs on a local copy of X Layer mainnet and says so on every screen. The documentation lists contract addresses as soon as they exist." },
];
