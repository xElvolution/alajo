import Link from "next/link";
import { CHIP_INFO, RULES } from "@alajo/chain";
import { Note } from "@/components/Blocks";
import { APP_URL } from "@/lib/links";

export default function Overview() {
  return (
    <>
      <p>
        Alajo runs rotating savings circles (ajo, esusu, chama, tontine) on X Layer. A group of {RULES.minSeats} to {RULES.maxSeats} people pays the same amount of USDT0 every round, and each round one seat takes the whole pot, until every seat has had its turn.
      </p>
      <p>
        In a traditional circle one person, the collector, holds everyone&apos;s money and keeps the record. Alajo removes that person. The rules live in a sequential circuit of {CHIP_INFO.nand} NAND gates and {CHIP_INFO.latch} latches, taped out on a TapeOut processor. The AlajoCircles contract holds the money and moves it only when the chip says so.
      </p>
      <h2 id="what-the-chip-decides">What the chip decides</h2>
      <ul>
        <li>Whether a payment is accepted (one per seat per round).</li>
        <li>When a round has been fully paid, so it closes in the same transaction.</li>
        <li>Which seat collects the pot.</li>
        <li>Which seats missed the round, so their share is taken from their bond, and that they move behind every seat that has not missed.</li>
        <li>When every seat has collected and the circle is finished.</li>
      </ul>
      <h2 id="what-the-contract-does">What the contract does</h2>
      <p>
        AlajoCircles keeps contributions and bonds, records seats, asks the chip one beat at a time through <code>step</code>, and transfers tokens exactly as the outputs say. It has no pause switch and no admin withdrawal. It runs behind an ERC1967 proxy: the owner can set the treasury and the fee (capped at 1%), and any upgrade waits 48 hours in public on chain before it can apply.
      </p>
      <h2 id="where-to-go-next">Where to go next</h2>
      <ul>
        <li><Link href="/how-it-works">How a circle works</Link>: seats, bonds, missed rounds, payouts and fees.</li>
        <li><Link href="/chip">The chip</Link>: inputs, outputs, state and the payout rule.</li>
        <li><Link href="/transparency">On-chain transparency</Link>: what you can check yourself, and where.</li>
        <li><Link href="/contracts">Contracts</Link>: addresses and the contract interface.</li>
      </ul>
      <Note tone="warn">
        <strong>Status.</strong> The contracts are written, tested and the chip is proven. The X Layer mainnet deployment has not happened yet, so the <Link href="/contracts">Contracts</Link> page shows Alajo&apos;s own addresses as not deployed. Until then the <a href={APP_URL + "/app"}>app</a> is open to look around and says on every screen that it is not live on X Layer yet.
      </Note>
    </>
  );
}
