import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Reveal } from "@/components/Reveal";
import { TEAM } from "@/content/team";

export const metadata: Metadata = { title: "Team · Alajo" };

export default function Team() {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-paper">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-5 pb-20 pt-12 sm:px-8 sm:pt-20">
        <Reveal>
          <p className="eyebrow">Team</p>
          <h1 className="wide mt-3 max-w-[16ch] text-[44px] leading-[0.98] text-ink sm:text-[68px]">The people building Alajo.</h1>
          <p className="mt-5 max-w-[56ch] text-[17px] leading-relaxed text-ink-2">Alajo is built in Lagos, for the savings circles people already run with family, friends and colleagues.</p>
        </Reveal>
        <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {TEAM.map((m, i) => (
            <Reveal as="li" key={m.name} delay={i * 0.06} className="card flex gap-4 p-5 sm:p-6">
              {m.photo
                ? <img src={m.photo} alt="" width={64} height={64} className="h-16 w-16 shrink-0 rounded-[12px] object-cover" />
                : <span aria-hidden className="wide flex h-16 w-16 shrink-0 items-center justify-center rounded-[12px] bg-wash text-[28px] text-ember">{m.name.slice(0, 1)}</span>}
              <div className="min-w-0">
                <h2 className="text-[19px] font-extrabold text-ink">{m.name}</h2>
                <p className="mt-0.5 text-[14.5px] font-semibold text-ink-2">{m.role}</p>
                {m.bio && <p className="mt-3 text-[14.5px] leading-relaxed text-ink-2">{m.bio}</p>}
                {m.links && m.links.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-3">
                    {m.links.map((l) => <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="text-[14px] font-bold text-ink underline decoration-line-2 underline-offset-4 hover:decoration-orange">{l.label}</a>)}
                  </div>
                )}
              </div>
            </Reveal>
          ))}
        </ul>
      </main>
      <SiteFooter />
    </div>
  );
}
