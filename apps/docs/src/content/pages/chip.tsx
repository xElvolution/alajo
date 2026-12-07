import { CHIP_INFO, PROOF, XLAYER, addressUrl } from "@alajo/chain";
import { Code, Table } from "@/components/Blocks";

export default function Chip() {
  return (
    <>
      <p>
        The Alajo chip is a TAP-02 sequential circuit: {CHIP_INFO.nand} NAND gates and {CHIP_INFO.latch} latches, {CHIP_INFO.bytes.toLocaleString("en-US")} bytes of netlist. It takes {CHIP_INFO.nIn} input bits, produces {CHIP_INFO.nOut} output bits and keeps {CHIP_INFO.nState} bits of state between beats.
      </p>

      <h2 id="processor">The TapeOut processor</h2>
      <p>
        TapeOut is a protocol for taping out gate-level circuits on chain. A processor mints components (NAND and LATCH transistors), and <code>tapeout</code> turns a netlist into a circuit owned as an ERC-721. Anyone can then call <code>step(id, state, inputs)</code>, a view function that runs one beat and returns the new state and the outputs.
      </p>
      <p>
        Alajo uses the processor at <a href={addressUrl(XLAYER.processor)} target="_blank" rel="noreferrer"><code>{XLAYER.processor}</code></a> on X Layer mainnet. The contract checks the chip&apos;s shape when it is deployed and refuses any circuit that is not {CHIP_INFO.nIn} in, {CHIP_INFO.nOut} out, {CHIP_INFO.nState} state bits.
      </p>

      <h2 id="state">State</h2>
      <p>Three bytes, one bit per seat (seat 1 is bit 0). The contract stores them exactly as <code>step</code> returns them.</p>
      <Table head={["Byte", "Name", "Meaning"]} rows={[
        ["0", "received", "Seats that have collected a pot"],
        ["1", "deferred", "Seats that missed a round and were moved back"],
        ["2", "paid", "Seats that have paid this round (cleared at every close)"],
      ]} />

      <h2 id="inputs">Inputs</h2>
      <p>One byte per beat.</p>
      <Code lang="text" title="input byte">{`bits 0-1  op      0 contribute, 1 close, 2 read
bits 2-4  seat    0..7
bits 5-7  size-1  circle size minus one (2..8 seats)`}</Code>

      <h2 id="outputs">Outputs</h2>
      <Table head={["Bits", "Output", "Meaning"]} rows={[
        ["0", <code key="a">accepted</code>, "A contribution is valid: the seat is in the circle and has not paid this round"],
        ["1", <code key="b">payout</code>, "This close pays a pot"],
        ["2-4", <code key="c">recipient</code>, "The seat that collects"],
        ["5-12", <code key="d">slash</code>, "Bitmap of seats that did not pay this round"],
        ["13", <code key="e">done</code>, "Every seat has collected; the circle is finished"],
        ["14", <code key="f">allPaid</code>, "Every seat has paid this round; the contract closes it now"],
      ]} />

      <h2 id="payout-rule">The payout rule</h2>
      <p>On a close beat the chip:</p>
      <ol>
        <li>slashes every active seat that has not paid, and adds those seats to <code>deferred</code>,</li>
        <li>looks at seats that have not collected yet and picks the lowest one that is not deferred,</li>
        <li>if all of them are deferred, picks the lowest deferred one,</li>
        <li>marks that seat received, clears <code>paid</code>, and reports <code>done</code> when every seat has received.</li>
      </ol>
      <p>This is the reference model the circuit was proven against, written independently of the netlist:</p>
      <Code lang="js" title="contracts/circuit/spec.mjs (close)">{`slash = active & ~paid
deferred = deferred | slash
waiting = active & ~received
q = (waiting & ~deferred) || (waiting & deferred)
if (q) { payout = 1; recipient = lowestBit(q); received |= 1 << recipient }
paid = 0`}</Code>

      <h2 id="why-fixed">What can and cannot change</h2>
      <ul>
        <li>A taped-out circuit cannot be changed. Its netlist is fixed on chain.</li>
        <li>AlajoCircles has no function to point it at another chip, reorder seats or pause a circle.</li>
        <li>The contract is upgradeable through a UUPS proxy, but only through a public 48 hour timelock: the owner must announce the new implementation on chain with <code>proposeUpgrade</code>, and it cannot apply until the delay has passed.</li>
      </ul>

      <h2 id="proof">Exhaustive proof</h2>
      <p>
        The chip has 2^24 states and 2^8 inputs. Before tape-out, every one of the {PROOF.transitions.toLocaleString("en-US")} transitions was evaluated and compared with the reference model, state and outputs, with zero mismatches ({PROOF.seconds} seconds, bitsliced across worker threads).
      </p>
      <Code lang="text" title="netlist sha256">{PROOF.netlistSha256}</Code>
    </>
  );
}
