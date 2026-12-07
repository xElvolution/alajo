import Link from "next/link";
import { CHIP_INFO, PROOF, RULES } from "@alajo/chain";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { AjoCard } from "@/components/AjoCard";
import { ChipDiagram } from "@/components/ChipDiagram";
import { CircleRing } from "@/components/CircleRing";
import { Reveal } from "@/components/Reveal";
import { APP_URL, DOCS_URL } from "@/lib/links";
import { FAQ } from "@/content/faq";

const fee = `${RULES.defaultFeeBps / 100}%`;

const STEPS = [
  { t: "Take a seat", b: "Join a circle of 2 to 8 people. Seat order is payout order, locked as seats fill. You lock a bond, or someone who backs you posts it." },
  { t: "Pay each round", b: "Daily, weekly, every two weeks or monthly. Each payment is one beat of the chip, which marks your seat paid." },
  { t: "Collect on your turn", b: "When the last seat pays, the round closes in the same transaction and the whole pot goes to the seat the chip names." },
  { t: "Take your bond back", b: "After the last payout, every seat withdraws what is left of its bond. Pay every round and you get all of it." },
];

const SAFETY = [
  { t: "No collector, no surprises", b: "There is no pause switch and no admin withdrawal. The fee is capped at 1% in code, and any contract upgrade is announced on chain and waits 48 hours in public before it applies." },
  { t: "The money stays in the contract", b: "Contributions and bonds sit in AlajoCircles until the chip names who gets paid. Nobody can withdraw on someone else's behalf." },
  { t: "Late rounds still close", b: "Once a round is due, anyone can close it. Unpaid seats are covered from their bond while it lasts. The default bond covers every round a seat could skip." },
  { t: "Every step is on chain", b: "Every payment, slash and payout is an event you can read on the X Layer explorer, with the chip state it produced." },
];

export default function Landing() {
  return (
    <div className="min-h-dvh overflow-x-clip bg-paper">
      <SiteHeader />

      <section className="mx-auto grid max-w-[1200px] gap-12 px-5 pb-16 pt-10 sm:px-8 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:pb-24 lg:pt-16">
        <div>
          <Reveal><p className="eyebrow">Savings circles, paid in USDT0 on X Layer</p></Reveal>
          <Reveal delay={0.06}><h1 className="wide mt-4 text-[48px] leading-[0.96] text-ink sm:text-[84px]">Ajo, with nobody holding the pot.</h1></Reveal>
          <Reveal delay={0.12}>
            <p className="mt-6 max-w-[52ch] text-[17.5px] leading-relaxed text-ink-2">
              Same group, same contribution, one person takes the whole pot every round. Alajo keeps all of that and removes the collector: the payout order, every payment and every penalty run in a TapeOut chip, and any contract upgrade waits 48 hours in public before it applies.
            </p>
          </Reveal>
          <Reveal delay={0.18} className="mt-8 flex flex-wrap gap-3">
            <a href={APP_URL + "/onboarding"} className="btn btn-orange">Start saving</a>
            <a href={DOCS_URL} className="btn btn-line">Read the docs</a>
          </Reveal>
          <Reveal delay={0.24}>
            <dl className="mt-10 grid max-w-[520px] grid-cols-3 gap-4 border-t border-line pt-5">
              {[["Seats", `${RULES.minSeats} to ${RULES.maxSeats}`], ["Paid in", "USDT0"], ["Fee", `${fee} of each pot`]].map(([k, v]) => (
                <div key={k}><dt className="text-[13px] text-ink-3">{k}</dt><dd className="mt-1 text-[15px] font-bold text-ink">{v}</dd></div>
              ))}
            </dl>
          </Reveal>
        </div>
        <Reveal delay={0.1} className="flex justify-center lg:justify-end"><AjoCard /></Reveal>
      </section>

      <section id="how" className="bg-orange text-on-orange">
        <div className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 sm:py-24">
          <Reveal><h2 className="wide max-w-[18ch] text-[38px] leading-[1] text-[#1e1712] sm:text-[58px]">Every round, one seat takes everything.</h2></Reveal>
          <ol className="mt-12 grid gap-10 md:grid-cols-2 md:gap-x-10 md:gap-y-12 lg:grid-cols-4 lg:gap-8">
            {STEPS.map((s, i) => (
              <Reveal as="li" key={s.t} delay={i * 0.08} className="border-t-[3px] border-[#1e1712] pt-5">
                <span className="wide-num text-[44px] leading-none text-[#1e1712]">{i + 1}</span>
                <h3 className="mt-4 text-[20px] font-extrabold text-[#1e1712]">{s.t}</h3>
                <p className="mt-2 max-w-[38ch] text-[15.5px] leading-relaxed text-[#2e1f15]">{s.b}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section id="safety" className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 sm:py-24">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <Reveal>
            <p className="eyebrow">The bond</p>
            <h2 className="wide mt-3 text-[34px] leading-[1.02] text-ink sm:text-[48px]">When someone misses, the circle does not break.</h2>
            <p className="mt-5 max-w-[50ch] text-[16.5px] leading-relaxed text-ink-2">
              In a market ajo, one missed payment means arguments and a short pot. Here the round closes on time anyway. The missing share comes out of that seat&apos;s bond, the next person is paid in full, and the late seat moves behind every seat that has not missed. The app proposes a bond of one share less than the number of seats, enough to cover even a seat that collects first and then stops paying.
            </p>
          </Reveal>
          <div className="grid grid-cols-2 gap-4 sm:gap-6">
            <Reveal delay={0.05}>
              <figure className="card flex h-full flex-col items-center p-4 sm:p-6">
                <div className="w-full max-w-[200px]"><CircleRing size={200} seats={["collected", "collected", "next", "plain", "missed", "plain"]} center="Round 3" caption="seat 5 unpaid" /></div>
                <figcaption className="mt-3 text-center text-[13.5px] text-ink-2">The round closes. Seat 5 owes one share.</figcaption>
              </figure>
            </Reveal>
            <Reveal delay={0.12}>
              <figure className="card flex h-full flex-col items-center p-4 sm:p-6">
                <div className="w-full max-w-[200px]"><CircleRing size={200} seats={["collected", "collected", "collected", "next", "missed", "plain"]} center="Round 4" caption="seat 5 is last" /></div>
                <figcaption className="mt-3 text-center text-[13.5px] text-ink-2">Seat 3 was paid in full. Seat 5 waits behind seat 6.</figcaption>
              </figure>
            </Reveal>
          </div>
        </div>
        <ul className="mt-14 grid gap-x-10 gap-y-8 border-t border-line pt-10 sm:grid-cols-2 lg:grid-cols-4">
          {SAFETY.map((s, i) => (
            <Reveal as="li" key={s.t} delay={i * 0.06}>
              <h3 className="text-[17px] font-extrabold text-ink">{s.t}</h3>
              <p className="mt-2 text-[14.5px] leading-relaxed text-ink-2">{s.b}</p>
            </Reveal>
          ))}
        </ul>
      </section>

      <section id="family" className="border-t border-line">
        <div className="mx-auto grid max-w-[1200px] gap-12 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1fr_1.05fr] lg:items-center">
          <Reveal>
            <p className="eyebrow">Family seats</p>
            <h2 className="wide mt-3 text-[34px] leading-[1.02] text-ink sm:text-[48px]">Back a seat for someone you trust.</h2>
            <p className="mt-5 max-w-[50ch] text-[16.5px] leading-relaxed text-ink-2">
              A sister abroad can post her brother&apos;s bond from her own wallet. He holds the seat, pays each round and collects the pot. If he misses, the share comes out of her bond and the circle is still paid. When the circle ends, what is left goes back to her.
            </p>
            <ul className="mt-7 max-w-[50ch] space-y-3 text-[15px] text-ink">
              <li className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-orange" />The member names the backer first. Nobody can back a seat uninvited.</li>
              <li className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-orange" />The backer can pay any round for the member, and the chip counts it as theirs.</li>
              <li className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-orange" />The most a backer can lose is the bond. They never hold the seat or the pot.</li>
            </ul>
            <a href={`${DOCS_URL}/features#family-seats`} className="btn btn-line mt-8">How family seats work</a>
          </Reveal>
          <Reveal delay={0.08}>
            <div className="card overflow-hidden">
              <div className="grid grid-cols-[1.2fr_1fr_1fr] gap-3 border-b border-line px-5 py-3.5 text-[13px] font-bold text-ink-3 sm:px-6">
                <span>When</span><span>Member</span><span>Backer</span>
              </div>
              {[
                ["Seat taken", "Pays nothing", "Posts the bond"],
                ["Each round", "Pays a share", "Can pay it for them"],
                ["A round missed", "Moves back in line", "Share cut from bond"],
                ["Their turn", "Collects the pot", "Nothing"],
                ["Circle ends", "Nothing", "Gets the rest back"],
              ].map(([w, m, b]) => (
                <div key={w} className="grid grid-cols-[1.2fr_1fr_1fr] gap-3 border-b border-line px-5 py-3.5 text-[14px] last:border-b-0 sm:px-6">
                  <span className="font-bold text-ink">{w}</span><span className="text-ink-2">{m}</span><span className="text-ink-2">{b}</span>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      <section id="chip" className="band-night">
        <div className="mx-auto grid max-w-[1200px] gap-12 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1fr_1fr] lg:items-center">
          <Reveal>
            <p className="eyebrow">The chip</p>
            <h2 className="wide mt-3 text-[34px] leading-[1.02] text-ink sm:text-[48px]">The collector is a circuit.</h2>
            <p className="mt-5 max-w-[50ch] text-[16.5px] leading-relaxed text-ink-2">
              {CHIP_INFO.nand} NAND gates and {CHIP_INFO.latch} latches remember who has collected, who missed and who has paid. It is taped out on a TapeOut processor on X Layer, and once taped out a circuit cannot be edited by anyone, including us. The contract only holds the money and does what each beat of the chip answers.
            </p>
            <dl className="mt-8 grid max-w-[520px] gap-4 border-t border-line pt-6 sm:grid-cols-2">
              <div><dt className="text-[13px] text-ink-3">In, {CHIP_INFO.nIn} bits</dt><dd className="mt-1 text-[14.5px] text-ink">what happened: pay, close or read, which seat, circle size</dd></div>
              <div><dt className="text-[13px] text-ink-3">Out, {CHIP_INFO.nOut} bits</dt><dd className="mt-1 text-[14.5px] text-ink">accepted, who gets the pot, who is slashed, done</dd></div>
            </dl>
            <p className="mt-6 max-w-[50ch] text-[14.5px] leading-relaxed text-ink-2">
              All {PROOF.transitions.toLocaleString("en-US")} possible transitions were checked against a plain reference model before tape-out, with zero mismatches.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={APP_URL + "/chip"} className="btn btn-orange">Ask the chip yourself</a>
              <a href={DOCS_URL + "/chip"} className="btn btn-line">How the chip works</a>
            </div>
          </Reveal>
          <Reveal delay={0.1} className="flex justify-center"><div className="w-full max-w-[460px]"><ChipDiagram /></div></Reveal>
        </div>
      </section>

      <section id="fees" className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 sm:py-24">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.2fr]">
          <Reveal>
            <p className="eyebrow">Fees</p>
            <h2 className="wide mt-3 text-[34px] leading-[1.02] text-ink sm:text-[48px]">One small cut of each pot. Nothing else.</h2>
            <p className="mt-5 max-w-[46ch] text-[16.5px] leading-relaxed text-ink-2">No sign-up fee, no monthly plan, no spread on your money. Alajo earns only when a pot is paid out.</p>
          </Reveal>
          <Reveal delay={0.08}>
            <dl className="divide-y divide-line border-y border-line">
              {[
                ["Circle fee", `${fee} of each pot`, "Taken in the payout transaction and sent to the Alajo treasury. The rest goes to the seat that collects."],
                ["Fee ceiling", `${RULES.maxFeeBps / 100}%`, "Written into the contract. A deployment with a higher fee is refused."],
                ["Your bond", "Returned", "One share, locked when you join. You withdraw what is left after the last payout."],
                ["Network", "OKB gas", "Paid to X Layer, not to Alajo. Measured on a fork of mainnet: about 0.000025 OKB for a payment."],
              ].map(([k, v, h]) => (
                <div key={k} className="grid gap-1 py-5 sm:grid-cols-[1fr_auto] sm:gap-6">
                  <div><dt className="text-[16px] font-bold text-ink">{k}</dt><dd className="mt-1 max-w-[52ch] text-[14px] leading-relaxed text-ink-2">{h}</dd></div>
                  <dd className="num text-[18px] font-extrabold text-ink sm:text-right">{v}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
      </section>

      <section id="faq" className="border-t border-line bg-sand/50">
        <div className="mx-auto grid max-w-[1200px] gap-10 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1fr_1.6fr]">
          <Reveal>
            <h2 className="wide text-[34px] leading-[1.02] text-ink sm:text-[48px]">Questions</h2>
            <p className="mt-4 max-w-[36ch] text-[15.5px] leading-relaxed text-ink-2">The full detail, with contract addresses and the chip&apos;s inputs and outputs, is in the <a href={DOCS_URL} className="font-bold text-ink underline decoration-line-2 underline-offset-4 hover:decoration-orange">documentation</a>.</p>
          </Reveal>
          <div className="divide-y divide-line border-y border-line">
            {FAQ.map((f, i) => (
              <Reveal key={f.q} delay={Math.min(i, 5) * 0.04}>
                <details className="group py-1">
                  <summary className="flex cursor-pointer items-center justify-between gap-4 py-4 text-[16.5px] font-bold text-ink">
                    {f.q}
                    <svg className="faq-plus shrink-0 text-ink-2 transition-transform duration-200" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>
                  </summary>
                  <p className="max-w-[62ch] pb-5 text-[15px] leading-relaxed text-ink-2">{f.a}</p>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 sm:py-24">
        <Reveal className="flex flex-col items-start justify-between gap-8 border-t-[3px] border-ink pt-10 md:flex-row md:items-end">
          <div>
            <h2 className="wide max-w-[16ch] text-[36px] leading-[1] text-ink sm:text-[52px]">Start a circle with the people you trust.</h2>
            <p className="mt-4 text-[15px] text-ink-2">Built in Lagos by <Link href="/team" className="font-bold text-ink underline decoration-line-2 underline-offset-4 hover:decoration-orange">the Alajo team</Link>.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href={APP_URL + "/onboarding"} className="btn btn-orange">Start saving</a>
            <a href={APP_URL + "/circles"} className="btn btn-line">Browse open seats</a>
          </div>
        </Reveal>
      </section>
      <SiteFooter />
    </div>
  );
}
