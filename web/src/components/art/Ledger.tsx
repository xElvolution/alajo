"use client";
import type { ActivityItem, CircleView } from "@/lib/alajo/client";
import { cx } from "@/components/ui/kit";

export type Cell = "paid" | "missed" | "due" | "future" | "collected-paid" | "collected-missed";

/**
 * The ajo card. Collectors in Lagos markets keep a card per member and tick a box for every contribution;
 * this is that card for the whole circle, rebuilt from the contract's events. Rows are seats, columns are rounds.
 */
export function buildLedger(c: CircleView, activity: ActivityItem[]) {
  const rows: Cell[][] = Array.from({ length: c.size }, () => Array.from({ length: c.size }, () => "future" as Cell));
  const collectedIn: (number | null)[] = Array.from({ length: c.size }, () => null);
  for (const a of activity) {
    if (a.kind === "contributed" && rows[a.seat]?.[a.round] !== undefined) rows[a.seat][a.round] = "paid";
    if (a.kind === "slashed" && rows[a.seat]?.[a.round] !== undefined) rows[a.seat][a.round] = "missed";
    if (a.kind === "paidOut") collectedIn[a.seat] = a.round;
  }
  if (c.phase === "running") {
    for (let s = 0; s < c.size; s++) if (rows[s][c.round] === "future") rows[s][c.round] = c.seats[s]?.paidThisRound ? "paid" : "due";
  }
  for (let s = 0; s < c.size; s++) {
    const r = collectedIn[s];
    if (r != null) rows[s][r] = rows[s][r] === "missed" ? "collected-missed" : "collected-paid";
  }
  return { rows, collectedIn };
}

export function Mark({ cell }: { cell: Cell }) {
  if (cell === "paid" || cell === "collected-paid")
    return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>;
  if (cell === "missed" || cell === "collected-missed")
    return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>;
  return null;
}

export function Ledger({ c, activity, compact }: { c: CircleView; activity: ActivityItem[]; compact?: boolean }) {
  const { rows } = buildLedger(c, activity);
  const cell = compact ? "h-8 w-8" : "h-9 w-9 sm:h-10 sm:w-10";
  return (
    <div className="no-scrollbar -mx-1 overflow-x-auto px-1">
      <table className="border-separate border-spacing-[4px]">
        <thead>
          <tr>
            <th className="pr-2 text-left text-[12.5px] font-semibold text-ink-3"><span className="sr-only">Seat</span></th>
            {Array.from({ length: c.size }, (_, r) => (
              <th key={r} scope="col" className={cx("num text-center text-[12.5px] font-semibold", c.phase === "running" && r === c.round ? "text-ember" : "text-ink-3")}>
                <span className="sr-only">Round </span>{r + 1}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, s) => {
            const me = c.seats[s]?.isMe;
            return (
              <tr key={s}>
                <th scope="row" className={cx("whitespace-nowrap pr-2 text-left text-[13.5px]", me ? "font-extrabold text-ink" : "font-semibold text-ink-2")}>
                  {me ? "You" : `Seat ${s + 1}`}
                </th>
                {row.map((v, r) => (
                  <td key={r} title={`Seat ${s + 1}, round ${r + 1}: ${v.replace("-", ", ")}`}
                    className={cx(cell, "rounded-[6px] text-center align-middle",
                      v === "collected-paid" || v === "collected-missed" ? "bg-orange text-on-orange"
                      : v === "paid" ? "bg-sand text-paid"
                      : v === "missed" ? "bg-missed/10 text-missed"
                      : v === "due" ? "border-[1.5px] border-dashed border-ember/60"
                      : "border border-line")}>
                    <span className="inline-flex"><Mark cell={v} /></span>
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function LedgerKey() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-2 text-[12.5px] text-ink-2">
      <span className="inline-flex items-center gap-1.5"><span className="inline-flex h-4 w-4 items-center justify-center rounded-[3px] bg-sand text-paid"><Mark cell="paid" /></span>Paid</span>
      <span className="inline-flex items-center gap-1.5"><span className="inline-flex h-4 w-4 items-center justify-center rounded-[3px] bg-missed/10 text-missed"><Mark cell="missed" /></span>Missed, bond covered it</span>
      <span className="inline-flex items-center gap-1.5"><span className="h-4 w-4 rounded-[3px] bg-orange" />Collected the pot</span>
      <span className="inline-flex items-center gap-1.5"><span className="h-4 w-4 rounded-[3px] border-[1.5px] border-dashed border-ember/60" />Due this round</span>
    </div>
  );
}
