const TERMS: [string, string][] = [
  ["Ajo", "A rotating savings circle, known as esusu, chama, tontine or 标会 elsewhere. Members pay in every round and take turns collecting the whole pot."],
  ["Bond", "An amount each member locks when joining. It covers missed rounds and is returned, minus anything slashed, after the circle finishes."],
  ["Backer", "A wallet that posts the bond for someone else's seat after that member names it. The backer never holds the seat or the pot; what is left of the bond comes back to the backer."],
  ["Bond cover", "How many missed rounds a bond pays in full. Full cover is N minus 1 contributions."],
  ["Beat", "One call to the chip's step function: the current state and one input in, a new state and outputs out."],
  ["Close", "The beat that ends a round: it slashes unpaid seats, names the recipient and clears the paid register."],
  ["Contribution", "The amount every seat pays each round."],
  ["Deferred", "The chip register of seats that missed a round. Deferred seats collect after all others."],
  ["Exposure", "The most the rest of a circle can lose to one seat from now on, if it stops paying the moment it has collected. Zero means its bond covers it."],
  ["Family seat", "A backed seat: the member holds it, a backer posted its bond."],
  ["Netlist", "The list of gates and latches that defines a circuit. Alajo's is 465 NAND and 24 LATCH elements."],
  ["Pot", "All contributions for a round, plus any amounts slashed from bonds. One seat receives it, minus the fee."],
  ["Processor", "A TapeOut contract that tapes out circuits and runs them with step."],
  ["Round length", "Seconds between rounds. A round can close earlier if every seat pays."],
  ["Seat", "A member's place in the circle. Seat order is payout order."],
  ["Slash", "Taking up to one contribution from an unpaid seat's bond when a round closes."],
  ["TAP-02", "The TapeOut specification for sequential circuits, which keep state between beats."],
  ["Tape-out", "Publishing a netlist to a TapeOut processor. After tape-out the circuit cannot be changed."],
  ["USDT0", "The token Alajo circles are paid in on X Layer."],
  ["X Layer", "The OKX layer 2 network, chain id 196, where Alajo runs. Gas is paid in OKB."],
];

export default function Glossary() {
  return (
    <dl>
      {TERMS.map(([t, d]) => (
        <div key={t}>
          <dt id={t.toLowerCase().replace(/[^a-z0-9]+/g, "-")}>{t}</dt>
          <dd>{d}</dd>
        </div>
      ))}
    </dl>
  );
}
