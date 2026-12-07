# Alajo

Rotating savings circles on X Layer, where the payout order, the contribution record and every penalty are decided by a sequential circuit taped out on TapeOut. The contract holds the money. The chip makes the calls.

## The problem

Ajo, esusu, susu, tontine, chit fund, tanda. Hundreds of millions of people save this way: a group pays the same amount every round and each round one member takes the whole pot. It works because it needs no bank, no credit score and no interest.

It breaks in one place: the collector. One person keeps the book, holds the cash, decides who is next and decides what happens to whoever is late. Collectors disappear with the pot. Collectors quietly move a friend up the line. A member who collected early stops paying and nobody can make them.

Moving the money on chain fixes custody, but a normal contract only moves the collector into Solidity, where the owner can still upgrade the rules or an admin key can reorder seats. Alajo puts the rules themselves into hardware: a gate level circuit, taped out on a TapeOut processor, that nobody can edit once it exists. The contract around it sits behind a UUPS proxy, and any upgrade must be announced on chain and wait 48 hours in public before it can apply.

## How a circle runs

1. Someone opens a circle: token (USDT0), amount per round, bond, round length, 2 to 8 seats. Their seat is seat 1.
2. Members join. Each join locks the bond, posted by the member or by a backer the member named (a family seat). The seat number is the starting place in the payout line. The last seat starts round 1.
3. Each round every seat pays the fixed amount. The last payment of a round closes it in the same transaction and the pot goes to whoever the chip names.
4. If the round deadline passes with someone unpaid, anyone can close the round. The chip names who missed. Their bond covers their share (so the collector still gets a full pot while the bond lasts; the app proposes N minus 1 shares, which covers every round a seat could skip) and the chip moves them behind every clean seat that has not collected.
5. After the last round, what is left of each bond goes back to whoever posted it.

## Bond cover and family seats

**Bond cover.** The dangerous member is the one who collects early and then stops paying: from then on every round they skip comes out of their bond. A seat that collects in round k still owes N minus k rounds, so the app proposes a bond of N minus 1 shares. At that bond every seat that pays every round collects a whole pot, minus the fee. With a bond of one share in an 8 seat circle, the first collector who walks away nets +5.96 shares at the others' expense; with 7 shares it nets the same as everyone, minus the 0.5% fee. Creators can choose less, and the create sheet, the join page and each circle page show the gap (the exposure) in USDT0.

**Family seats.** A member names a backer (`nameBacker`, no money moves) and sends a link. The backer posts the bond from their own wallet (`joinFor`), and the member holds the seat and collects the pot. Missed rounds are cut from the backer's bond, the backer can pay any round for the member (`contributeFor`, which anyone can call), and `withdrawBond(id, seat)` returns what is left to the backer. The chip is unchanged, so its exhaustive proof still covers every decision; backer accounting is contract logic with its own tests.

Every step goes through `cpu.step(chipId, state, input)` on the TapeOut processor. The contract never decides who collects or who is penalised; it reads the output bits and moves tokens accordingly.

## The chip

A TAP-02 netlist of **465 NAND gates and 24 LATCH elements** (489 elements, 3,351 bytes), built from a gate level generator in `contracts/circuit/alajo.mjs` with structural hashing and constant folding.

**State, 24 latches (3 bytes)**

| bits | meaning |
|---|---|
| `received[8]` | seat has already collected a pot |
| `deferred[8]` | seat missed a round and goes behind clean seats |
| `paid[8]` | seat has paid this round |

**Input, 8 bits**: `op` (2 bits: contribute, close, read) | `seat` (3 bits) | `size - 1` (3 bits).

**Output, 15 bits**: `accepted`, `payout`, `recipient` (3 bits), `slash` (8 bits, one per seat), `done`, `allPaid`.

**Rules in gates**

- Contribute: accepted only if the seat is inside the circle and has not paid this round. Sets `paid[seat]`. `allPaid` goes high when every active seat has paid.
- Close: `slash = active & ~paid`. Slashed seats get `deferred` set. The recipient is the lowest active seat that has not collected and is not deferred (using the updated deferred bits); if there is none, the lowest deferred seat that has not collected. The recipient gets `received` set, `paid` clears for the next round, and `done` goes high when every active seat has collected.
- Read: returns the outputs and leaves the state untouched. The app uses this, plus the same netlist evaluated in the browser, to show the projected payout order.

**Proof.** The machine has 2^24 states and 2^8 inputs. `contracts/circuit/prove.mjs` evaluates the netlist on all **4,294,967,296 transitions**, bitsliced across worker threads, and compares state and outputs against the reference model in `contracts/circuit/spec.mjs`. Every one matches (about 41 seconds). The result and the netlist sha256 are in `contracts/circuit/proof.json`:

```
e4214faf05be4a3e746531082f76124f5885bf1e647795c23e58892862732947
```

## Architecture

```
apps/web/             the app (Next.js, :3490): onboarding, home, circles, circle routes, chip decoder, settings
apps/landing/         the public site (Next.js, :3491): landing and team
apps/docs/            the documentation (Next.js, :3492): its own dark reading layout
packages/chain/       shared, non-visual: contract ABIs, chip constants and proof, X Layer addresses
contracts/            AlajoCircles.sol, TapeOut interfaces, Foundry tests, deploy script
contracts/circuit/    netlist generator, reference model, exhaustive prover, node tests
contracts/ops/        local fork bring up, mainnet deploy wrapper, gas and OKB measurements
qa/                   screenshot, UI gate and end to end scripts
notes/                design and competition research
```

The three apps are independent Next.js projects in one Bun workspace. They share no CSS, Tailwind setup or UI components; the only shared code is `@alajo/chain`.

**Contract.** `AlajoCircles` keeps money and time: deposits, bonds, the pot, deadlines and the chip state as a `bytes3` per circle. Each `contribute` calls `step` with op contribute. When the output says `allPaid`, it calls `step` again with op close inside the same transaction. `closeRound` is open to anyone after the deadline. A 0.5% fee on each pot goes to the treasury. Deployed as a UUPS implementation behind an ERC1967 proxy. The owner can set the treasury and the fee (capped at 1% in code) and can upgrade only through a public 48 hour timelock: `proposeUpgrade` announces the new implementation, `cancelUpgrade` drops it, and `upgradeToAndCall` is refused until the delay has passed. No pause, no admin withdrawal. Reentrancy guarded; custom errors for every rejection.

**Processor.** The chip is taped out on the TapeOut processor at `0xAa13ae45b0B2D52f210Ad7Ef12997113a0ebAF21` on X Layer mainnet (transistors at `0xBdfaCbDdD158EaC441a5C4F721D88C6B242CD39b`). The Foundry fork suite runs the real processor against our own TAP-02 evaluator on random beats to confirm they agree bit for bit.

**App.** Next.js 16, React 19, Tailwind 4, viem. All chain reads go through the app's own `/api/rpc` route with a method allowlist, so provider URLs and raw errors never reach the browser; failures are mapped to one plain line. The circle routes:

- `/circles` start a circle or find an open seat
- `/circle/[id]` the round, the pot and the seat ring
- `/circle/[id]/contribute` pay this round, with a live preview of what the chip will do
- `/circle/[id]/order` the payout line as the chip projects it
- `/circle/[id]/payout` your pot receipt, or close an overdue round
- `/circle/[id]/penalty` every seat's record, slashes, bond withdrawal
- `/circle/[id]/join` take a seat and lock the bond
- `/chip` the chip decoder: state bits, a live `step` call on the processor, and the proof
- `/app` home: the circle that needs you, and eight shortcuts (seven most used, then More)
- `/more` every feature, grouped; features that need a circle say so instead of linking nowhere
- `/settings` theme (light, dark, system), wallet and network

## Tests

| suite | what | result |
|---|---|---|
| `node contracts/circuit/prove.mjs` | all 4,294,967,296 transitions against the model | pass |
| `node --test contracts/circuit/alajo.test.mjs` | well formed netlist, size, published file, a full story with a miss, double pay, bad seat, read, 1M sampled beats | 9 pass |
| `forge test` | contract unit tests and fuzzing (netlist vs model, whole circle invariants: money conserved, everyone collects once) | 14 pass |
| `forge test --match-contract SeatsTest` | bond cover (the 8 seat walk away at 1 and 7 shares, any seat walking away at any size, random misses) and family seats (naming, posting, slash from the backer's bond, paying for a member, refund, money conserved) | 10 pass |
| `forge test --match-path test/Fork.t.sol --fork-url https://rpc.xlayer.tech` | real processor vs our evaluator, a full circle with real USDT0 | 2 pass |
| `python3 qa/e2e.py` | pay, close and receive, payout receipt, back a seat from the member's link, name a backer and get seated by them, join, chip step, create circle, at 390 and 1280 | 12 pass |
| `python3 qa/gate.py BASE OUT ROUTES` | every route of each app at 390 and 1280, OS dark and light: contrast, invisible text, overlap, under nav, voids, overflow, copy | web 68, landing 12, docs 36 pass |

## Gas and cost on X Layer mainnet

Measured by running the exact transactions against a fork of X Layer mainnet (`apps/web/scripts/estimate-mainnet.ts`, output in `contracts/ops/mainnet-estimate.json`) at the live gas price of 0.02 gwei.

| step | gas | OKB |
|---|---:|---:|
| Mint 465 NAND (protocol fee 0.00066) | 83,611 | 0.000662 |
| Mint 24 LATCH (protocol fee 0.00066) | 83,634 | 0.000662 |
| Tape out the chip (fee 0.0013) | 1,590,184 | 0.001332 |
| Deploy AlajoCircles | 1,931,920 | 0.000039 |
| **Deploy total** | **3,689,349** | **0.002694** |
| Create circle | 309,622 | 0.0000062 |
| Join | 140,323 | 0.0000028 |
| Contribute | ~1,225,000 | 0.0000245 |
| Last contribute (step, close, payout) | ~2,400,000 | 0.000048 |
| Close an overdue round with a slash | 1,262,805 | 0.0000253 |
| Withdraw bond | ~85,000 | 0.0000017 |
| **Full 3 seat circle, 3 rounds, one miss** | **14,341,148** | **0.000287** |

Deploy plus one full circle: **0.00298 OKB**. Almost all of it is TapeOut's fixed fees.

## Run it locally

Needs Foundry, Bun and Node 22.

```bash
bun install                                  # one install for the whole workspace
contracts/ops/local-up.sh                    # anvil fork of X Layer mainnet on :8546, tape out, deploy, seed three circles
cd apps/web && ALAJO_RPC_URL=http://127.0.0.1:8546 bun run dev   # app, http://localhost:3490
cd apps/landing && bun run dev               # site, http://localhost:3491
cd apps/docs && bun run dev                  # docs, http://localhost:3492
```

The local fork uses the real processor and the real USDT0 contract; balances exist only on your machine and the app labels them that way.

## Deploy to X Layer mainnet

```bash
export ALAJO_DEPLOYER_KEY=...   # read by the forge script from the environment, never printed
export ALAJO_TREASURY=0x...
contracts/ops/deploy-mainnet.sh                     # simulation against mainnet state
ALAJO_MAINNET_YES=1 contracts/ops/deploy-mainnet.sh # broadcast
```

The wrapper checks the chain id is 196, writes `contracts/deployments/xlayer.json` and prints the `NEXT_PUBLIC_ALAJO_*` values that switch the app to mainnet.

## Local deployment

| | |
|---|---|
| network | local fork of X Layer mainnet (chain 196) |
| processor | `0xAa13ae45b0B2D52f210Ad7Ef12997113a0ebAF21` |
| chip id | 8 (local fork only) |
| AlajoCircles | `0xB72b4F30aACD03d70b1b64173b2171a3000A3c3B` (local fork only) |

Mainnet addresses go here after the deploy.

## License

MIT

## Environment

| app | variable | purpose |
|---|---|---|
| web | `NEXT_PUBLIC_ALAJO_NETWORK` | `xlayer` for mainnet; unset runs against the local fork |
| web, docs | `NEXT_PUBLIC_ALAJO_CIRCLES`, `NEXT_PUBLIC_ALAJO_CHIP_ID`, `NEXT_PUBLIC_ALAJO_TREASURY`, `NEXT_PUBLIC_ALAJO_FEE_BPS` | mainnet deployment, printed by the deploy wrapper |
| web | `ALAJO_RPC_URL` | upstream RPC behind the app's own `/api/rpc` route |
| web | `NEXT_PUBLIC_DOCS_URL` | where the Docs links point |
| landing | `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_DOCS_URL` | where Open app and Docs point |
| docs | `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SITE_URL` | header links |
