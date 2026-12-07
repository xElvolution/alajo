import Link from "next/link";
import { AlajoLogo } from "@/components/brand/Logo";
import { NetworkBadge } from "@/components/shell/NetworkBadge";
import { AjoCard } from "@/components/landing/AjoCard";
import { ChipPackage } from "@/components/art/ChipPackage";
import { CircleRing } from "@/components/art/CircleRing";
import { CHIP } from "@/lib/alajo/chip";
import proof from "@/lib/alajo/data/proof.json";

const STEPS = [
  { t: "Take a seat", b: "Seat order is payout order. You lock one share as a bond, so a missed round never leaves the pot short." },
  { t: "Pay each round", b: "Every payment is one beat of the chip. It marks your seat paid, and the last payment of the round closes it." },
  { t: "Collect on your turn", b: "The chip names the seat and the contract sends the whole pot in the same transaction. Straight to your wallet." },
];

const seats = (states: ("collected" | "next" | "plain" | "missed")[]) => states.map((state) => ({ state }));

export default function Landing() {
  return (
    <div className="min-h-dvh overflow-x-clip bg-paper">
      <header className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-5 pt-5 sm:px-8">
        <AlajoLogo size={28} />
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline-flex"><NetworkBadge /></span>
          <Link href="/app" className="act act-ink act-sm">Open app</Link>
        </div>
      </header>

      <section className="mx-auto grid max-w-[1200px] gap-12 px-5 pb-16 pt-12 sm:px-8 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:pt-20">
        <div>
          <p className="text-[15px] font-bold text-ember">Savings circles, paid in USDT0 on X Layer</p>
          <h1 className="wide mt-4 text-[52px] leading-[0.96] text-ink sm:text-[84px]">Ajo, with nobody holding the pot.</h1>
          <p className="mt-6 max-w-[52ch] text-[17.5px] leading-relaxed text-ink-2">
            Same group, same contribution, one person takes the whole pot every round. Alajo keeps all of that and removes the collector: the payout order, every payment and every penalty run in a TapeOut chip that nobody can change once the circle starts.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/onboarding" className="act act-orange">Start saving</Link>
            <Link href="/chip" className="act act-line">See the chip</Link>
          </div>
        </div>
        <div className="flex justify-center lg:justify-end"><AjoCard /></div>
      </section>

      <section className="slab-orange rounded-none">
        <div className="mx-auto max-w-[1200px] px-5 py-14 sm:px-8 sm:py-20">
          <h2 className="wide max-w-[18ch] text-[38px] leading-[1] text-ink sm:text-[58px]">Every round, one seat takes everything.</h2>
          <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
            {STEPS.map((s, i) => (
              <li key={s.t} className="border-t-[3px] border-ink pt-5">
                <span className="wide-num text-[44px] leading-none text-ink">{i + 1}</span>
                <h3 className="mt-4 text-[20px] font-extrabold text-ink">{s.t}</h3>
                <p className="mt-2 max-w-[38ch] text-[15.5px] leading-relaxed text-ink-2">{s.b}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 sm:py-24">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <div>
            <h2 className="wide text-[34px] leading-[1.02] text-ink sm:text-[48px]">When someone misses, the circle does not break.</h2>
            <p className="mt-5 max-w-[50ch] text-[16.5px] leading-relaxed text-ink-2">
              In a market ajo, one missed payment means arguments and a short pot. Here the round closes on time anyway. The chip takes the missing share from that seat&apos;s bond, pays the next person in full, and moves the late seat to the back of the line.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:gap-6">
            <figure className="card flex flex-col items-center p-4 sm:p-6">
              <div className="w-full max-w-[200px]"><CircleRing size={200} seats={seats(["collected", "collected", "next", "plain", "missed", "plain"])} center="Round 3" caption="seat 5 unpaid" /></div>
              <figcaption className="mt-3 text-center text-[13.5px] text-ink-2">The round closes. Seat 5 owes one share.</figcaption>
            </figure>
            <figure className="card flex flex-col items-center p-4 sm:p-6">
              <div className="w-full max-w-[200px]"><CircleRing size={200} seats={seats(["collected", "collected", "collected", "next", "missed", "plain"])} center="Round 4" caption="seat 5 is last" /></div>
              <figcaption className="mt-3 text-center text-[13.5px] text-ink-2">Seat 3 was paid in full. Seat 5 waits behind seat 6.</figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className="slab-night rounded-none border-0">
        <div className="mx-auto grid max-w-[1200px] gap-12 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[1fr_1fr] lg:items-center">
          <div>
            <h2 className="wide text-[34px] leading-[1.02] text-ink sm:text-[48px]">The collector is a circuit.</h2>
            <p className="mt-5 max-w-[50ch] text-[16.5px] leading-relaxed text-ink-2">
              {CHIP.nand} NAND gates and {CHIP.latch} latches remember who has collected, who missed and who has paid. The contract only holds the money and does what each beat of the chip answers. All {proof.transitions.toLocaleString("en-US")} possible transitions were checked against a reference model before tape-out, with zero mismatches.
            </p>
            <Link href="/chip" className="act act-orange mt-8 inline-flex">Ask the chip yourself</Link>
          </div>
          <div className="flex justify-center"><div className="w-full max-w-[460px]"><ChipPackage tone="orange" /></div></div>
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 sm:py-24">
        <div className="flex flex-col items-start justify-between gap-8 border-t-[3px] border-ink pt-10 md:flex-row md:items-end">
          <h2 className="wide max-w-[16ch] text-[36px] leading-[1] text-ink sm:text-[52px]">Start a circle with the people you trust.</h2>
          <div className="flex flex-wrap gap-3">
            <Link href="/onboarding" className="act act-orange">Start saving</Link>
            <Link href="/circles" className="act act-line">Browse open seats</Link>
          </div>
        </div>
        <footer className="mt-16 flex flex-wrap items-center justify-between gap-4 text-[13.5px] text-ink-3">
          <AlajoLogo size={22} animated={false} />
          <span>TapeOut chip on X Layer · paid in USDT0 · 0.5% fee on each pot</span>
          <Link href="/chip" className="font-bold text-ink-2 hover:text-ink">How the chip works</Link>
        </footer>
      </section>
    </div>
  );
}
