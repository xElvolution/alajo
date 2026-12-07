const QA: { id: string; q: string; a: React.ReactNode }[] = [
  { id: "who-holds", q: "Who holds the money?", a: "The AlajoCircles contract. Only the member a payout or bond belongs to can receive it, and only when the chip says so. There is no admin withdrawal." },
  { id: "miss", q: "What happens if I miss a round?", a: "Once the round is due, anyone can close it. Up to one contribution is taken from your bond (or your backer&apos;s) and added to the pot, the miss is counted on your seat, and you move behind every seat that has not missed." },
  { id: "early", q: "Does a round always wait for the deadline?", a: "No. The moment the last seat pays, the round closes and the pot goes out in that transaction." },
  { id: "order", q: "Can the payout order change?", a: "Only through missed rounds. Seats collect in seat order; a seat that misses moves behind the seats that have not missed." },
  { id: "change-rules", q: "Can Alajo change the rules, the fee or freeze a circle?", a: "The chip cannot be edited by anyone. The contract is upgradeable, but every upgrade is announced on chain and waits 48 hours in public before it can apply, so members see it coming. The fee is capped at 1% in code. There is no pause function and no admin withdrawal." },
  { id: "fee", q: "What is the fee?", a: "0.5% of each pot, taken in the payout transaction and sent to the treasury. The contract refuses any fee above 1%." },
  { id: "bond-back", q: "When do I get my bond back?", a: "After the last payout. withdrawBond returns whatever is left to whoever posted it; if the seat never missed, that is all of it." },
  { id: "whole", q: "Is the pot always whole?", a: "Only when bonds are big enough. A pot is short when a seat misses after its bond has run out. With the default bond of N minus 1 contributions, every seat that pays every round collects a whole pot, minus the fee; a smaller bond leaves a gap, which the app shows before anyone joins." },
  { id: "backer", q: "Can someone else post my bond?", a: "Yes. Name their wallet as your backer, send them the link, and they post the bond from their own wallet. You hold the seat and collect the pot. Missed rounds come out of their bond, and what is left goes back to them." },
  { id: "wallet", q: "Which wallet and tokens do I need?", a: "A wallet that works on X Layer, such as OKX Wallet, USDT0 for contributions and bonds, and a little OKB for gas." },
  { id: "size", q: "How big can a circle be?", a: "2 to 8 seats. The chip keeps one bit per seat in each of its three registers." },
  { id: "live", q: "Is Alajo on mainnet?", a: "Yes. Alajo is live on X Layer mainnet. The AlajoCircles proxy is 0x9A3C6ae766C61B07BAA16e402cF32EF23a013Ca0, its implementation is 0xb223E59b48E559830E23390ff90aB96572B989d3, and the chip is id 27. The Contracts page lists them with explorer links." },
];

export default function Faq() {
  return (
    <>
      {QA.map((x) => (
        <section key={x.id}>
          <h2 id={x.id}>{x.q}</h2>
          <p>{x.a}</p>
        </section>
      ))}
    </>
  );
}
