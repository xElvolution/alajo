import Link from "next/link";
import { XLAYER } from "@alajo/chain";
import { Table } from "@/components/Blocks";

export default function Transparency() {
  return (
    <>
      <p>Everything that moves money in Alajo is a public transaction on X Layer. You do not need to trust the app: every number it shows can be read from the contract and the chip directly.</p>

      <h2 id="events">Events</h2>
      <p>AlajoCircles emits an event for every change. Together they rebuild the full history of a circle.</p>
      <Table head={["Event", "When"]} rows={[
        [<code key="1">CircleCreated</code>, "A circle is created, with its token, contribution, bond, round length, size and name"],
        [<code key="2">Joined</code>, "A member takes a seat and locks the bond"],
        [<code key="3">Started</code>, "The last seat fills; carries the first due time"],
        [<code key="4">Contributed</code>, "A payment is accepted; carries the chip state it produced"],
        [<code key="5">Slashed</code>, "An unpaid seat's share is taken from its bond"],
        [<code key="6">PaidOut</code>, "A pot is sent; carries the net amount and the fee"],
        [<code key="7">RoundClosed</code>, "A round closes; carries the new state, the raw chip outputs and the next due time"],
        [<code key="8">Finished</code>, "Every seat has collected"],
        [<code key="9">BondWithdrawn</code>, "What is left of a seat's bond is returned"],
        [<code key="10">BackerNamed</code>, "A member agrees to a backer (or clears it)"],
        [<code key="11">Backed</code>, "A backer posts the bond and the member takes the seat"],
        [<code key="12">PaidFor</code>, "Someone pays a round for a member"],
        [<code key="13">BondReturned</code>, "A backed seat's bond goes back to the backer"],
      ]} />

      <h2 id="reads">Reading state</h2>
      <ul>
        <li><code>getCircle(id)</code>: settings, phase, round, pot so far and the chip state.</li>
        <li><code>getSeats(id)</code>: every member, its backer if any, bond left, total received and missed rounds.</li>
        <li><code>chipRead(id)</code>: asks the chip with a read beat and returns its current state and outputs, without changing anything.</li>
        <li><code>circleCount()</code>, <code>seatPlusOne(id, member)</code>, <code>cpu</code>, <code>chipId</code>, <code>treasury</code>, <code>feeBps</code>, <code>owner</code>, <code>implementation</code>, and any announced upgrade in <code>pendingImplementation</code> and <code>upgradeReadyAt</code>.</li>
      </ul>

      <h2 id="verify">What you can check, and where</h2>
      <Table head={["Question", "How to check"]} rows={[
        ["Is the rule set the one described here?", <>Read <code key="a">chipId</code> and <code key="b">cpu</code> on AlajoCircles, then <code key="c">circuitInfo(chipId)</code> on the processor: 8 in, 15 out, 24 state bits.</>],
        ["Did the chip really decide this payout?", <>Take the state before the close and call the processor&apos;s <code key="d">step</code> with a close input. The outputs match the <code key="e">RoundClosed</code> event.</>],
        ["Who has paid this round?", <>Byte 2 of the state in <code key="f">getCircle</code>, or the <code key="g">Contributed</code> events for the round.</>],
        ["Where did the fee go?", <>The <code key="h">PaidOut</code> event and the token transfer to <code key="i">treasury</code>.</>],
        ["Can anyone change the rules?", "The chip cannot be edited. The contract source is verified on the explorer once deployed: no pause, fee capped at 1%, and any upgrade shows up in pendingImplementation and waits 48 hours before it can apply."],
      ]} />
      <p>Transactions and contract reads are on the <a href={XLAYER.explorer} target="_blank" rel="noreferrer">X Layer explorer</a>. Addresses are on the <Link href="/contracts">Contracts</Link> page.</p>

      <h2 id="app-reads">How the app reads the chain</h2>
      <p>The web app sends chain reads through its own RPC route, which forwards only read methods and returns plain error messages. Contract revert names (for example <code>Rejected</code> or <code>TooEarly</code>) are passed through so the app can explain what the chip refused.</p>
    </>
  );
}
