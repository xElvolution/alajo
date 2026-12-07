# Alajo against the TapeOut Accelerate field

Read on 7 Dec 2026 (Lagos time). Sources: the official X Layer TapeOut Accelerate page and its rules (see `/workspace/hackathons/Project-TapeOut.md`), about 15 GitHub searches across roughly 290 public repos, the tapeout.link news hub, the two X Layer TapeOut live streams, and live screenshots of rival sites taken today (`notes/study/rivals/*.png`). The submission list itself is a private Google Form, so "the field" means every public entry we could reach, about 150.

There are no past winners: this is the first TapeOut Accelerate. The closest signal of taste is what X Layer put on stage: Ember World (a playable game), Laika (an AI character), TapeLaunch (a revenue product in one step), and later TapeFly, TapeUP, TapeLiquid, YouTape and AntNestWars. Every one of them is something a person uses, not a technique.

## How it is judged

1. **User value and commercial potential**: real need, target market, long term growth and sustainable operations. Listed first, and the form asks for the revenue model.
2. **Innovation**: originality in circuit design, product features or user experience, and new use cases for TapeOut.
3. **Ecosystem integration**: TapeOut circuits, contracts or on chain data on X Layer, or DeWEB, FabX, TapeCode, TapeKit, TapeSend. No tool is required.
4. **Product readiness and user experience**: working core features, a full user journey, a low technical barrier.
5. **Video**: three minutes or less covering problem, features, users, business model and how TapeOut is used.

Prize pool 100,000 USDT (20,000 first, five at 10,000, five at 6,000), paid in milestones. Deadline Tuesday 8 Dec 2026, 00:59 WAT.

## The shape of the field

| Lane | Entries | What a judge has seen by now |
| --- | --- | --- |
| Policy and guard chips for vaults and agents | about 25 | "Allow if the rule passes" with `eval` in front of a vault |
| Escrow released by a circuit | about 15 | Milestone, delivery, refund and commission escrows |
| Games and circuit life | about 15 | Arena fights, gacha pets, flies with NAND brains |
| Developer tools and explorers | about 20 | Compilers, optimizers, inspectors, simulators |
| Miner finance and circuit markets | about 12 | Bounties, rentals, yield on FabX mining |
| Raffles and fair draws | about 7 | Commit reveal plus a circuit that maps seed to winner |
| Messaging, media and commerce | about 10 | Paid inbox, release registries, DeWEB shops |
| **Savings circles (ajo, esusu, chama, ROSCA)** | **0 besides Alajo** | Nothing. A GitHub search for rosca, ajo, esusu, chama and savings circle returned only a single user savings vault |

## Rival by rival

Each entry: what it does, how it looks (from today's screenshot where we have one), and how Alajo beats it in product, story and UI. Where a rival is ahead, it says so.

### Voxro (voxro.shieldsuite.xyz), the strongest entry read
- **Does**: a paid priority inbox. A sender locks USDT0, a LATCH circuit raises the price as the queue fills, the recipient's reply releases payment, otherwise it refunds. Live on mainnet for a week, 19 tests, 512 transitions proven, a 2:45 video, agents pay through x402.
- **Looks**: black terminal page, acid green type, monospace counters, a green bordered panel showing a queue. Strong mood, reads as a tool for crypto natives.
- **Alajo beats it**
  - Product: Voxro's chip prices one queue; Alajo's chip runs a whole money relationship among many people over months: seat order, every payment, every missed round and every payout. Its state space is 2^24 states by 2^8 inputs and all 4,294,967,296 transitions are proved against a reference model, against Voxro's 512.
  - Story: "your inbox, priced" is clever; "nobody can run off with the pot" is a fear hundreds of millions of savers already have. Ajo is how markets in West Africa save; the same circle is the tontine, the chama, the 标会 and the tanda.
  - UI: a warm, plain language consumer app with one decision per screen, versus a terminal.
  - Where Voxro is ahead: it is on mainnet with real transactions and has a video. Alajo's mainnet deploy is scripted and costed (about 0.003 OKB) and waits only on Elvolution's go.

### Latch (okblatch.xyz)
- **Does**: buy OKB on dips and take profit on rises, the rule decided by a chip. 80 tests, live site.
- **Looks**: dark green and black, a yellow block grid for the chip state, big serif headline, dense trading panels.
- **Alajo beats it**: Latch is in the most crowded lane (rule as a chip in front of a vault, about 25 entries). Alajo is a consumer product with a clear user, a fee on every pot, and a social loop: each circle brings five to eight people at once. Latch's audience is traders who already have bots.

### Stamp (Madhav-Gupta-28/Stamp)
- **Does**: floor plus upside split of tokenized shares, 372 tests. Deep and careful.
- **Alajo beats it**: Stamp is infrastructure for issuers; its user is a protocol. Alajo's user is a trader in Balogun market or a nurse saving for rent, and the full loop (join, pay, collect, penalty) works in the browser today. Readiness and user value favour Alajo; Stamp's test count is higher, which Alajo answers with exhaustive proof of the whole chip rather than sampled tests.

### TapeEarn (MELcodes99/tapeearn), live on mainnet and DeWEB 1.2.474
- **Does**: bounties with escrowed USDT0 and circuit decided payouts.
- **Alajo beats it**: TapeEarn is one payout per task; Alajo is a recurring commitment that brings users back every week or month for the life of the circle, which is the retention story the commercial criterion asks for. TapeEarn is ahead on DeWEB hosting; Alajo's static export can go to DeWEB with the same deploy approval.

### Unswappable, Sealed Split, Hardline, Forgeout
- Unswappable (release registry on DeWEB and TapeRelay) and Forgeout (circuit compiler) serve developers. Hardline (policy compiler with proofs) is the most rigorous policy chip. Sealed Split is the most original primitive in the field (private inputs between two browsers).
- **Alajo beats them** on user value and readiness for ordinary people. On innovation, Alajo's claim is different from theirs: not a new primitive, but the first time a TapeOut sequential chip carries a multi party financial agreement end to end, with money moving on its answers.

### Featured projects: Ember World, Laika, TapeLaunch, TapeFly, TapeUP, TapeLiquid, YouTape, AntNestWars
- **Look**: game art (Ember World, TapeFly's dark yellow game board), trading terminals (TapeUP, TapeLiquid), a site builder (YouTape).
- **Alajo's position**: none of the featured projects is about saving money or serves African users. X Layer has been rewarding products people use; Alajo is the only entry built for the informal savings market and the English and African audience the ecosystem is missing (most of it is Chinese language today).
- TapeFly (featured 24 Nov, 160 tests, 50 NAND brain) wins on delight; Alajo answers with a chip that holds real money and a story a judge can explain in one sentence.

### TapeLock savings (slowwwkiss/tapelock), the closest entry by topic
- **Does**: a single user OKB vault with a time lock. 110 NAND, combinational `eval` over 65,536 inputs.
- **Alajo beats it**: savings alone is a timer; a savings circle is credit without a bank. Alajo is many users, a sequential chip with memory (24 latches advanced by `step`), penalties, a queue that reorders, and payouts. 465 NAND plus 24 LATCH against 110 NAND, and 2^32 proved transitions against 2^16.

### Onile (onile-one.vercel.app), the closest by audience
- **Does**: a referee for Nigerian games of luck. Live on mainnet, with a video.
- **Looks**: cream background, hand drawn illustrated characters, red orange buttons, a big friendly headline ("How's your luck today?"), playful scratch cards.
- **Alajo beats it**: same audience, opposite need. Onile is about chance; Alajo is about discipline and trust, the thing a family actually relies on. Visually both are warm, so Alajo deliberately avoids illustration and cream: it uses flat squared surfaces, a stretched market signage typeface, and domain drawings (seat ring, ajo card ledger, payout ticket) instead of characters.

### Sotechy (sotechy.shop)
- **Does**: a trusted checkout for shops in Nigeria, escrow released by a circuit.
- **Looks**: black and yellow orange, phone mockups, a sunburst, app store badges. The only other orange heavy entry.
- **Alajo beats it**: Sotechy is one escrow per purchase in a crowded lane. Visually Alajo's orange is a single disciplined brand colour on off white or cocoa, never a gradient or sunburst, and numbers stay in neutral ink.

### Kickoff (kick0ff.com), chipshop, ProofDrop, FairGrid, fishwire, Khasi
- **Kickoff**: score predictions locked before kickoff. Warm white page, serif headline, one form card. Clean, but a prediction game.
- **chipshop**: "your shop is a chip". Cream and charcoal, monospace stats strip. A storefront, payments as a feature.
- **ProofDrop**: giveaways decided by a circuit. White, bold black type, a ticket card with a big number. The raffle lane.
- **FairGrid**: payroll rules employees can check. Plain white document page with long paragraphs.
- **fishwire**: payments that "swim" phone to phone, a cartoon whale and phones on a blue sky.
- **Khasi**: a social feed with a lime button on a near black page.
- **Alajo beats them** on depth of chip use (each of these evaluates one rule; Alajo's chip keeps state across a whole circle), on recurring revenue (0.5% of every pot, every round), and on a complete journey: onboarding, wallet, browse, create, invite, join with bond, pay, see the order, close a round, collect, see penalties, withdraw bond.

### TapeShop, TapeCircle and other commerce or chat entries
- TapeShop has OKB checkout on testnet only; TapeCommerce runs payments in local simulation. Alajo runs every payment on a fork of X Layer mainnet against the real TapeOut processor and the real USDT0 contract, so the code path is the mainnet path.

## Why Alajo, in one paragraph for the judges

Ajo, esusu, chama, tontine, 标会: hundreds of millions of people save in rotating circles, and the weak point is always the same, the person who holds the money. Alajo removes that person. The payout order, every payment and every penalty are a sequential TapeOut chip of 465 NAND and 24 LATCH on X Layer, proved over all 4,294,967,296 transitions; the contract only keeps the USDT0 and does what each beat of the chip answers. A missed payment is covered from the member's bond and the chip moves them to the back of the line. The app proposes a bond of N minus 1 shares, and at that bond every seat that pays every round collects a whole pot, checked by Foundry fuzz tests; a smaller bond can leave a pot short and the app shows the gap. Family seats let a relative or friend post a member's bond from their own wallet and get back what is left, which no other circle we found offers. Revenue is 0.5% of every pot. It is the only savings circle in the field and the only consumer finance product built for the English and African audience the ecosystem is still missing.

## Honest gaps, and the plan for each

| Gap | Status |
| --- | --- |
| Mainnet deployment | Script and cost estimate ready (`ops/deploy-mainnet.sh`, `ops/mainnet-estimate.json`: about 0.00298 OKB for deploy plus one full circle). Needs Elvolution's explicit go and a funded key. |
| DeWEB hosting | Not done. The app can export statically; publishing to a circuit container needs the mainnet circuit and his go. |
| Video | Not made. Proposed beats: the collector who ran, five wallets, round 3, one member misses, the chip covers it from the bond and moves them back, the pot lands, the chip page proof. |
| Real users | Only local test wallets so far; first real circle should be his own group. |
| Public repo | Deliberately none, by his instruction. The form asks for an access link and addresses; that needs a decision before submission. |
