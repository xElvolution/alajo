# Alajo design system

Built from scratch for Alajo on 7 Dec 2026. Nothing is shared with any other product: no fonts, colours, components, logo or layouts carried over.

## What we took from the best (measured, `notes/study/values.json` and screenshots)

| Product | Measured | Value we took |
| --- | --- | --- |
| Mercury | display weight 480, h1 45px, buttons 32 to 40px tall with 32 to 40px radius, cards radius 12, one blue used only on the primary action | One brand colour, spent only on the single primary action per screen and on the one thing that matters (the seat that collects next). Calm card radius of 12. |
| Monzo | display weight 800, h1 48.8px, ink rgb(9,23,35) not pure black, 48px buttons | Heavy display weight for headlines, a tinted near black ink instead of #000, 48px tall actions so thumbs never miss. |
| Wise | h1 96px weight 800, ink rgb(22,51,0) on a lime field, 48px buttons | Confidence to set a single huge number or sentence and let it carry the screen; brand field used as a full block, not as glow. |
| Linear | Inter 510, h1 64px with -1.4px tracking, cards radius 8 to 12 with a 1px low alpha hairline | Tight negative tracking on display type, hairlines instead of shadows for structure, dark mode built from tinted surfaces and alpha borders. |
| Monzo savings, Mercury personal, PiggyVest, Cash App, Revolut, Ramp (full page captures) | Savings products lead with the amount and the date, then one action | Every money screen leads with the figure and when it happens, then one action. |

What we refused from them: pills everywhere (Monzo, Wise), gradient glows, stat tile grids, uppercase eyebrow labels.

## Palette

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| paper | #faf6f0 | #120e0b | page |
| sand | #f2eae0 | #1d1712 | wells, quiet fills |
| card | #ffffff | #1a1410 | cards |
| ink | #1e1712 | #faf3ea | text and numbers |
| ink-2 | #5c4f45 | #d4c6b8 | secondary text |
| ink-3 | #6e6157 | #ab9c8f | tertiary text |
| line | #e7ddd1 | rgba(250,240,230,.09) | hairlines |
| line-2 | #d3c4b3 | rgba(250,240,230,.19) | strong hairlines, dashed open seats |
| orange (brand) | #f26b1d | #ff7a2f | primary action, the seat that collects next, the orange slab |
| ember | #b4460c | #ff9a5c | orange text on paper |
| wash | #fde6d5 | rgba(255,122,47,.14) | orange tag fill, my row highlight |
| night | #241a14 | #261c16 | cocoa slab for rules and status |
| paid | #13703f | #4cc27e | paid, ticks |
| missed | #c9283e | #ff6b7c | missed, penalties |

Rules: numbers are always ink. Green only means paid. Red only means missed. Orange is never a gradient and never a glow.

## Type

- **Archivo**, width axis stretched to 112%, weight 800, tracking -0.035em: headlines and big figures. Wide, square shouldered letters like painted market signage.
- **Hanken Grotesk**: all reading text and labels, sentence case only.
- **JetBrains Mono**: addresses, hashes, chip state bits.

## Shape and motion

- Squared radii: 4 (tags), 8 (actions, fields), 12 (cards), 16 (slabs). No pills.
- Actions are 48px tall (38px small).
- Motion is short and functional: segments of the logo ring step around, ajo card cells tick in, meters fill. All of it stops under reduced motion.

## Motifs, all from the domain

- **The seat ring**: a circle split into one segment per seat around the pot. Ink has collected, orange collects next, red outline missed and moved back, dashed is open. It is the logo, the overview, the join picker and the onboarding art.
- **The ajo card**: collectors in Lagos markets keep a card per member and tick a box for every contribution. Alajo's ledger is that card for the whole circle: ticks for payments, crosses for misses, orange where the pot was collected.
- **The payout ticket**: a perforated slip that shows what you received, the block and the chip's answer.
- **The queue**: payout order as a timeline of rounds.
- **The chip package**: a datasheet drawing of the real chip, with the signal groups of the taped out netlist on its pins and the 24 latches as a register.

## Compositions

| Screen | Composition |
| --- | --- |
| Landing | Wide headline beside a live ajo card filling in; full bleed orange band with three numbered steps; a before and after pair of rings showing what happens on a miss; cocoa band with the chip package; closing line |
| Onboarding | Four step rail, text on one side, a large drawing that changes with each step |
| Home | Greeting and one sentence summary, the orange focus slab with what you owe and the Pay action, your circles as ledger rows, open seats |
| Circles | Filter tabs, ledger rows, create sheet with a live ring preview |
| Circle overview | Large ring with legend beside a cocoa round status slab, the ajo card, the day book |
| Pay | Checkout card with the figure and what the chip will do, the roster beside it, a full result screen after paying |
| Order | Timeline of rounds with my round highlighted, the rule in a cocoa slab |
| Payout | Perforated ticket when received, otherwise the pot equation and the close round panel |
| Record | My standing as one big figure, bond meter, the ajo card, bonds seat by seat, the penalty rule |
| Join | Seat picker ring with my seat in orange, the offer card with the pledge and the bond action |
| Chip | Datasheet drawing beside the facts, the live register and question console, three signal groups, the proof |
| Not found | "This seat is empty" beside a ring with one dashed seat |
