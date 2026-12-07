import type { CircleView, SeatView } from "./client";

/**
 * Bond sizing. One share is one contribution. The risk a bond protects against is a seat that collects its
 * pot and then stops paying: from then on every round it skips is covered from its bond, and only from its
 * bond. A seat that collects in round k (1 based) still owes N minus k rounds after that.
 *
 * With a bond of N minus 1 shares even the first collector is fully covered, so every seat that pays every
 * round collects a whole pot, minus the fee. Foundry tests in contracts/test/Seats.t.sol check this for every
 * circle size, for any seat walking away, and for random misses.
 */

/** The bond the app proposes: N minus 1 shares. */
export function defaultBond(size: number, contribution: bigint): bigint {
  return BigInt(Math.max(0, size - 1)) * contribution;
}

/** Rounds a seat still owes after it collects, if it collects in round `k` (1 based). */
const owedAfter = (size: number, k: number) => Math.max(0, size - k);

/**
 * What the honest seats can lose if the first collector stops paying right after collecting, with this
 * bond. Zero means the bond covers it.
 */
export function walkAwayExposure(size: number, contribution: bigint, bond: bigint): bigint {
  const owed = BigInt(owedAfter(size, 1)) * contribution;
  return owed > bond ? owed - bond : 0n;
}

/** How many missed rounds a bond covers in full. */
export function roundsCovered(contribution: bigint, bond: bigint): number {
  return contribution > 0n ? Number(bond / contribution) : 0;
}

/**
 * The most the rest of the circle can lose to this seat from now on, if it stops paying the moment it has
 * collected (or now, if it has already collected). Uses the chip's projected order for seats still waiting.
 */
export function seatExposure(c: CircleView, s: SeatView): bigint {
  if (c.phase === "finished") return 0n;
  let owed: number;
  if (s.collected) {
    // rounds not closed yet, less this round if it already paid it
    owed = c.size - c.round - (s.paidThisRound ? 1 : 0);
  } else {
    const at = c.order.indexOf(s.seat);
    const k = c.round + (at < 0 ? c.size - c.round : at + 1);
    owed = owedAfter(c.size, k);
  }
  const need = BigInt(Math.max(0, owed)) * c.contribution;
  return need > s.bondLeft ? need - s.bondLeft : 0n;
}

/** Total exposure across seats: what the honest members of this circle could lose, at most, from now on. */
export function circleExposure(c: CircleView): bigint {
  return c.seats.reduce((t, s) => t + seatExposure(c, s), 0n);
}
