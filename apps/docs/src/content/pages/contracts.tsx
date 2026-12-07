import { CHIP_INFO, RULES, XLAYER, addressUrl } from "@alajo/chain";
import { Address, Code, Note, Table } from "@/components/Blocks";
import { DEPLOYED } from "@/lib/deployment";

export default function Contracts() {
  const d = DEPLOYED;
  return (
    <>
      <p>All contracts are on X Layer mainnet (chain id {XLAYER.chainId}). Alajo&apos;s own addresses are listed below with their explorer links.</p>
      {!d && <Note tone="warn">Alajo has not been deployed to X Layer mainnet yet. The TapeOut and USDT0 contracts below are live third-party contracts that Alajo will use.</Note>}

      <h2 id="alajo">Alajo</h2>
      <div className="mt-3 border-t border-rule">
        <Address name="AlajoCircles (proxy)" note="The address apps use. Holds contributions and bonds, runs every beat through the chip." value={d?.circles ?? null} href={d ? addressUrl(d.circles) : undefined} />
        <Address name="AlajoCircles implementation" note="The logic behind the proxy. Upgradeable only through the public 48 hour timelock." value="0xb223E59b48E559830E23390ff90aB96572B989d3" href={addressUrl("0xb223E59b48E559830E23390ff90aB96572B989d3")} />
        <Address name="Owner" note="Sets the treasury and the fee (capped at 1%) and can propose upgrades, which wait 48 hours." value="0xcB2863eb710eF1b78F709915D74A8cFb7de47BD9" href={addressUrl("0xcB2863eb710eF1b78F709915D74A8cFb7de47BD9")} />
        <Address name="Alajo chip id" note={`Circuit id on the processor: ${CHIP_INFO.nand} NAND, ${CHIP_INFO.latch} LATCH.`} value={d && d.chipId > 0n ? d.chipId.toString() : null} />
        <Address name="Treasury" note={`Receives the ${(d?.feeBps ?? RULES.defaultFeeBps) / 100}% circle fee.`} value={d?.treasury ?? null} href={d ? addressUrl(d.treasury) : undefined} />
      </div>

      <h2 id="third-party">TapeOut and token</h2>
      <div className="mt-3 border-t border-rule">
        <Address name="TapeOut processor (Circuits)" note="Where the chip is taped out; Alajo calls its step function." value={d?.processor ?? XLAYER.processor} href={addressUrl(d?.processor ?? XLAYER.processor)} />
        <Address name="TapeOut transistors" note="NAND and LATCH components minted for the tape-out." value={XLAYER.transistors} href={addressUrl(XLAYER.transistors)} />
        <Address name="TapeOut processor factory" note="TAP-10 factory on X Layer." value={XLAYER.tapeoutFactory} href={addressUrl(XLAYER.tapeoutFactory)} />
        <Address name="USDT0" note="The token circles are paid in (6 decimals)." value={XLAYER.usdt0} href={addressUrl(XLAYER.usdt0)} />
      </div>

      <h2 id="network">Network</h2>
      <Table head={["Setting", "Value"]} rows={[
        ["Network", XLAYER.name],
        ["Chain id", String(XLAYER.chainId)],
        ["Public RPC", <code key="r">{XLAYER.rpc}</code>],
        ["Gas token", "OKB"],
      ]} />

      <h2 id="interface">Interface</h2>
      <p>The functions members and integrators use. Amounts are in token units.</p>
      <Code lang="solidity" title="AlajoCircles">{`function createCircle(address token, uint128 contribution, uint128 bond, uint64 period, uint8 size, string name) returns (uint256 id)
function join(uint256 id)
function contribute(uint256 id)
function closeRound(uint256 id)                   // anyone, once the round is due
function withdrawBond(uint256 id, uint8 seat)     // after the circle is finished; pays whoever posted the bond

// family seats
function nameBacker(uint256 id, address backer)   // member agrees to a backer; no money moves
function joinFor(uint256 id, address member)      // the named backer posts the bond, the member holds the seat
function contributeFor(uint256 id, address member) // anyone pays a round for a member

function getCircle(uint256 id) view returns (Circle)
function getSeats(uint256 id) view returns (Seat[])
function chipRead(uint256 id) view returns (bytes3 state, uint16 outputs)
function circleCount() view returns (uint256)
function backerNamed(uint256 id, address member) view returns (address)

uint8 constant MAX_SEATS = ${RULES.maxSeats};
uint16 constant MAX_FEE_BPS = ${RULES.maxFeeBps};`}</Code>
      <h3 id="errors">Errors</h3>
      <Table head={["Error", "Meaning"]} rows={[
        [<code key="1">BadParams</code>, "Circle settings outside the limits, or a fee above the ceiling"],
        [<code key="2">NotOpen</code>, "The circle is not taking seats"],
        [<code key="3">AlreadyJoined</code>, "This address already holds a seat in the circle"],
        [<code key="4">NotRunning</code>, "The circle has not started or is finished"],
        [<code key="5">NotMember</code>, "The caller has no seat in the circle"],
        [<code key="6">Rejected</code>, "The chip refused the payment (already paid this round)"],
        [<code key="7">TooEarly</code>, "The round is not due yet"],
        [<code key="8">NotFinished</code>, "Bonds can only be withdrawn after the last payout"],
        [<code key="9">NothingToWithdraw</code>, "No bond left, or already withdrawn"],
        [<code key="n1">NotNamed</code>, "joinFor from a wallet the member has not named as backer"],
        [<code key="n2">NotBondOwner</code>, "withdrawBond called by someone other than the member or the backer"],
        [<code key="10">BadChip</code>, "The processor returned a chip of the wrong shape"],
      ]} />
    </>
  );
}
