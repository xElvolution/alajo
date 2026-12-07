"use client";
import { useCircleCtx } from "@/components/circle/CircleContext";
import { ActivityList } from "@/components/circle/Activity";
import { LocalPanel } from "@/components/circle/LocalPanel";
import { BondCover } from "@/components/circle/BondCover";
import { CircleRing, ringSeats } from "@/components/art/CircleRing";
import { Ledger, LedgerKey } from "@/components/art/Ledger";
import { Arrow, ButtonLink, DataNote, ErrorLine, Heading, Item, Skeleton } from "@/components/ui/kit";
import { fmtDuration, fmtToken, ordinal } from "@/lib/alajo/format";

export default function CircleOverview() {
  const { circle: c, error, activity, now, loading } = useCircleCtx();
  if (error && !c) return <ErrorLine message={error} />;
  if (!c) return loading ? <div className="card h-[380px] p-6"><Skeleton className="h-6 w-40" /></div> : <ErrorLine message="This circle does not exist." />;

  const paid = c.seats.filter((s) => s.paidThisRound).length;
  const left = now && c.roundDue ? c.roundDue - now : null;
  const me = c.me;
  const next = c.nextRecipient != null ? c.seats[c.nextRecipient] : null;
  const center = c.phase === "open" ? `${c.joined}/${c.size}` : c.phase === "finished" ? "Done" : fmtToken(c.pot, 6, 0);
  const caption = c.phase === "open" ? "seats taken" : c.phase === "finished" ? "every seat collected" : `of ${fmtToken(c.fullPot, 6, 0)} in the pot`;

  return (
    <div className="space-y-10">
      <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr]">
        <section className="card flex flex-col items-center gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="w-full max-w-[300px] shrink-0"><CircleRing seats={ringSeats(c)} size={300} center={center} caption={caption} /></div>
          <ul className="grid w-full grid-cols-2 gap-x-4 gap-y-3 text-[13.5px] text-ink-2 sm:grid-cols-1">
            <li className="flex items-center gap-2.5"><span className="h-3.5 w-3.5 rounded-[3px] bg-ink" />Collected</li>
            <li className="flex items-center gap-2.5"><span className="h-3.5 w-3.5 rounded-[3px] bg-orange" />Collects next</li>
            <li className="flex items-center gap-2.5"><span className="h-3.5 w-3.5 rounded-[3px] border-2 border-missed" />Missed, moved back</li>
            <li className="flex items-center gap-2.5"><span className="h-3.5 w-3.5 rounded-[3px] bg-paid" />Paid this round</li>
            {c.phase === "open" && <li className="flex items-center gap-2.5"><span className="h-3.5 w-3.5 rounded-[3px] border-[1.5px] border-dashed border-line-2" />Open seat</li>}
          </ul>
        </section>

        <section className="slab-night flex flex-col p-6 sm:p-8">
          {c.phase === "open" ? (
            <>
              <p className="text-[15px] font-semibold text-ink-2">Waiting for {c.size - c.joined} more</p>
              <h2 className="wide mt-2 text-[34px] text-ink sm:text-[40px]">Rounds start when the last seat is taken</h2>
              <p className="mt-3 text-[15px] leading-relaxed text-ink-2">Seat order is payout order, so whoever joins next collects {ordinal(c.joined + 1)}. Send the invite link to people you trust to pay.</p>
              {!me && <ButtonLink href={`/circle/${c.id}/join`} tone="ink" className="mt-auto self-start">Take seat {c.joined + 1}</ButtonLink>}
            </>
          ) : c.phase === "finished" ? (
            <>
              <p className="text-[15px] font-semibold text-ink-2">Paid out in total</p>
              <div className="wide-num mt-2 text-[56px] text-ink sm:text-[72px]">{fmtToken(c.seats.reduce((a, s) => a + s.received, 0n), 6, 0)}</div>
              <p className="mt-3 text-[15px] leading-relaxed text-ink-2">Every seat collected once. What is left of each bond can be withdrawn from the record.</p>
              <ButtonLink href={`/circle/${c.id}/penalty`} tone="ink" className="mt-auto self-start">Open the record</ButtonLink>
            </>
          ) : (
            <>
              <p className="text-[15px] font-semibold text-ink-2">Round {c.round + 1} of {c.size}</p>
              <h2 className="wide mt-2 text-[30px] text-ink sm:text-[36px]">
                {paid === c.size ? "Everyone has paid" : `${paid} of ${c.size} have paid`}
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
                {next ? <>When it closes, the chip sends {fmtToken(c.fullPot, 6, 0)} USDT0 less the fee to <b className="text-ink">{next.isMe ? "you" : `seat ${next.seat + 1}`}</b>.</> : "Every seat has collected."}
              </p>
              <div className="mt-6 divide-y divide-line border-y border-line">
                <Item label="Closes" value={left == null ? "…" : left > 0 ? `in ${fmtDuration(left)}` : "Due now"} />
                {me && <Item label="Your turn" value={me.roundsUntilMine == null ? "Collected" : me.roundsUntilMine === 0 ? "This round" : `In ${me.roundsUntilMine} rounds`} />}
                {me && <Item label="Your bond left" value={`${fmtToken(c.seats[me.seat].bondLeft)} USDT0`} />}
              </div>
              <div className="mt-6 flex flex-wrap gap-2.5">
                {me && !me.paidThisRound && <ButtonLink href={`/circle/${c.id}/contribute`} tone="ink">Pay {fmtToken(c.contribution, 6, 0)} USDT0</ButtonLink>}
                {left != null && left <= 0 && <ButtonLink href={`/circle/${c.id}/payout`} tone="line">Close the round</ButtonLink>}
                <ButtonLink href={`/circle/${c.id}/order`} tone="line">Payout order</ButtonLink>
              </div>
            </>
          )}
        </section>
      </div>

      <LocalPanel />

      <BondCover c={c} />

      <div className="grid gap-10 lg:grid-cols-[auto_1fr] lg:gap-14">
        <section>
          <Heading title="The ajo card" lead="Every seat, every round, from the contract's own records." />
          <div className="mt-5">{activity ? <Ledger c={c} activity={activity} /> : <Skeleton className="h-48 w-[320px]" />}</div>
          <div className="mt-4"><LedgerKey /></div>
          <Arrow href={`/circle/${c.id}/penalty`} className="mt-5">Penalties and bonds</Arrow>
        </section>
        <section className="min-w-0">
          <Heading title="Day book" />
          <div className="mt-3"><ActivityList items={activity} circle={c} /></div>
        </section>
      </div>
      <DataNote />
    </div>
  );
}
