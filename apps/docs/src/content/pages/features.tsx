import { RULES } from "@alajo/chain";
import { Code, Note, Table } from "@/components/Blocks";

export default function Features() {
  return (
    <>
      <p>Two features sit on top of the core circle. Family seats let a second person carry a seat&apos;s risk with real money. Bond cover sizes that money so the pot is whole. Neither changes the chip: the payout order, every acceptance and every slash are still the taped-out circuit&apos;s outputs, and its exhaustive proof still covers them. Backer accounting is contract logic, written and tested like the rest of AlajoCircles.</p>

      <h2 id="family-seats">Family seats</h2>
      <p>A member can have someone else post their bond: a sister abroad, a parent, a friend who vouches for them. The member holds the seat, pays each round and collects the pot. The backer posts the bond from their own wallet, can pay any round for the member, and gets back whatever is left of the bond when the circle finishes.</p>
      <p>This turns a promise into collateral from a person who knows the member, without anyone holding the money for anyone else. The contract keeps the bond, the chip decides when it is cut, and the backer can watch every round on chain.</p>

      <h2 id="backer-flow">How backing works</h2>
      <ol>
        <li><strong>The member names the backer.</strong> On the join page, the member enters the backer&apos;s wallet and signs <code>nameBacker(id, backer)</code>. No money moves. The member can clear it, or still join and post their own bond instead.</li>
        <li><strong>The member sends a link.</strong> The app gives a link to <code>/circle/&lt;id&gt;/back?member=&lt;address&gt;</code>.</li>
        <li><strong>The backer posts the bond.</strong> The backer opens the link, sees the bond, the round amount and the seat, and signs <code>joinFor(id, member)</code>. The bond comes from the backer&apos;s wallet and the member takes the next seat. Only the wallet the member named can do this.</li>
        <li><strong>During the circle.</strong> The backer&apos;s page shows the seat&apos;s status, bond left and this round. <code>contributeFor(id, member)</code> pays a round for the member; the chip counts it exactly like the member paying. Anyone can pay a round for a member this way.</li>
        <li><strong>At the end.</strong> <code>withdrawBond(id, seat)</code> sends what is left of the bond to the backer. The member or the backer can call it.</li>
      </ol>
      <Note>The creator of a circle takes seat 1 inside <code>createCircle</code>, so seat 1 always posts its own bond. Every other seat can be backed.</Note>

      <h2 id="backer-money">Where the money goes</h2>
      <Table head={["Event", "Member", "Backer"]} rows={[
        ["Seat taken", "Pays nothing", "Posts the bond"],
        ["Member pays a round", "Pays one contribution", "Nothing"],
        ["Backer pays a round for them", "Nothing", "Pays one contribution"],
        ["Member misses a round", "Seat moves back in line", "Up to one contribution is cut from the bond into the pot"],
        ["Member's turn", "Receives the pot, minus the fee", "Nothing"],
        ["Circle finishes", "Nothing", "Receives what is left of the bond"],
      ]} />
      <p>The most a backer can lose is the bond. The backer never holds the seat, never receives the pot and cannot be charged anything beyond the bond and the rounds they choose to pay.</p>

      <h2 id="bond-cover">Bond cover</h2>
      <p>A bond pays for missed rounds, one contribution per miss, until it runs out. The risky moment is a seat that collects early and then stops paying: from then on every round it skips comes out of its bond. A seat that collects in round k still owes {"N minus k"} rounds, so the first collector owes the most, {"N minus 1"}.</p>
      <p>That is why the app proposes a bond of N minus 1 contributions. With it, every seat that pays every round collects a whole pot, minus the {RULES.defaultFeeBps / 100}% fee. A creator can choose a smaller bond; the create sheet and the join page then say how much the other seats could be short.</p>
      <Code lang="text" title="first collector walks away, in shares (one share = one contribution)">{`net for the seat that walks = N x (1 - fee) - 1 - bond

8 seats, bond 1 share   ->  +5.96 shares: it keeps most of the pot, honest seats lose
8 seats, bond 7 shares  ->  -0.04 shares: the same as every honest seat, only the 0.5% fee`}</Code>
      <p>The trade-off is real: a full bond locks more money at the start. It is returned in full to anyone who pays every round.</p>

      <h2 id="exposure">Exposure</h2>
      <p>Each circle page lists every seat&apos;s bond and its exposure: the most the rest of the circle could lose to that seat from now on, if it stopped paying the moment it had collected. For seats still waiting, the app uses the chip&apos;s projected payout order. Zero everywhere is shown as full cover.</p>

      <h2 id="tested">How it is tested</h2>
      <p>The Foundry suite in <code>contracts/test/Seats.t.sol</code> runs every case through the real Alajo netlist:</p>
      <ul>
        <li>8 seats, bond of 1 share, seat 1 pays round 1, collects and stops: it nets exactly +5.96 shares and an honest seat loses more than a share.</li>
        <li>The same walk away with a bond of 7 shares: every seat, including the one that walked, ends at minus the fee only.</li>
        <li>Fuzzed over every size from 2 to 8 and any seat walking away after it collects, with a bond of N minus 1: every honest seat is whole and the walker never comes out ahead.</li>
        <li>Fuzzed random misses by any seats in any rounds, with a bond of N minus 1: every seat that never missed collects a whole pot.</li>
        <li>Backed seats: only the named wallet can post the bond, the member pays nothing to join, a miss is cut from the backer&apos;s bond while the collector still gets a whole pot, a round paid by the backer counts, and the rest of the bond goes to the backer. A fuzzed backed circle conserves every token across members, backer, treasury and contract.</li>
      </ul>
    </>
  );
}
