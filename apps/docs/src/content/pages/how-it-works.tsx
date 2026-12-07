import { RULES } from "@alajo/chain";
import { Note, Table } from "@/components/Blocks";

export default function HowItWorks() {
  return (
    <>
      <p>A circle moves through three phases: <strong>Open</strong> while seats fill, <strong>Running</strong> while rounds are paid and closed, and <strong>Finished</strong> once every seat has collected.</p>

      <h2 id="creating">Creating a circle</h2>
      <p>The creator picks the token, the contribution per round, the bond, the round length and the number of seats, and takes seat 1. The contract refuses a circle that breaks its limits:</p>
      <Table head={["Setting", "Rule in the contract"]} rows={[
        ["Seats", `${RULES.minSeats} to ${RULES.maxSeats}`],
        ["Contribution", "More than zero, in token units (USDT0 has 6 decimals)"],
        ["Round length", `At least ${RULES.minPeriodSecs} seconds. The app offers daily, weekly, every two weeks and monthly.`],
        ["Name", `Up to ${RULES.maxNameBytes} bytes`],
        ["Bond", "Any amount, set by the creator. The app proposes N minus 1 contributions (full cover) and shows the gap if the creator picks less."],
      ]} />

      <h2 id="seats">Seats and payout order</h2>
      <p>Members join in order, and seat order is payout order. Joining locks the bond in the contract, posted by the member or, for a family seat, by a backer the member named (see <a href="/features#family-seats">Features</a>). When the last seat fills, the circle starts and the first round is due one round length later.</p>

      <h2 id="contributions">Contributions</h2>
      <p>Each round, every seat pays one contribution with <code>contribute</code>. The chip accepts one payment per seat per round and marks the seat paid. A second payment in the same round is rejected.</p>
      <p>When the chip reports that every seat has paid, the round closes inside that same transaction. Nobody has to wait for the deadline.</p>

      <h2 id="missed-rounds">Missed rounds and the bond</h2>
      <p>If a round reaches its due time with seats still unpaid, anyone can call <code>closeRound</code>. The chip names every unpaid seat in its <code>slash</code> output. For each of them the contract:</p>
      <ol>
        <li>takes up to one contribution from that seat&apos;s remaining bond and adds it to the pot,</li>
        <li>counts the missed round on the seat,</li>
        <li>and the chip marks the seat as moved back.</li>
      </ol>
      <p>A seat that has been moved back collects only after every seat that has not missed. Among seats in the same group, the lowest seat number collects first.</p>
      <Note>A bond of k contributions covers k missed rounds in full. Once a bond has run out, the slash takes what is left, so that round&apos;s pot can be smaller. With the default bond of N minus 1 contributions, every seat that pays every round collects a whole pot, minus the fee. See <a href="/features#bond-cover">Bond cover</a> for why and how it is tested.</Note>

      <h2 id="payout">Payout and the closing transaction</h2>
      <p>Closing a round, either by the last payment or by <code>closeRound</code>, runs one close beat on the chip. If the chip reports a payout, the contract takes the fee from the pot, sends it to the treasury and sends the rest to the member in the seat the chip names, all in that transaction. The next round is then due one round length later.</p>

      <h2 id="finishing">Finishing and bond withdrawal</h2>
      <p>When every seat has collected, the chip reports <code>done</code> and the circle is finished. Calling <code>withdrawBond(id, seat)</code> returns whatever is left of a seat&apos;s bond to whoever posted it: the member, or the backer of a family seat. The member or the backer can call it. A seat that paid every round gets the whole bond back.</p>

      <h2 id="fees">Fees</h2>
      <Table head={["What", "Amount", "Who receives it"]} rows={[
        ["Circle fee", `${RULES.defaultFeeBps / 100}% of each pot (the deployment setting)`, "Alajo treasury, in the payout transaction"],
        ["Fee ceiling", `${RULES.maxFeeBps / 100}%`, "Enforced by the contract constructor"],
        ["Network gas", "Paid in OKB", "X Layer, not Alajo"],
      ]} />
      <p>Gas measured by running the exact transactions on a fork of X Layer mainnet at 0.02 gwei: about 0.0000062 OKB to create a circle, 0.0000028 OKB to join and 0.0000245 OKB for a payment.</p>
    </>
  );
}
