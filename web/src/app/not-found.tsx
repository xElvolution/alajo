import Link from "next/link";
import { AlajoLogo } from "@/components/brand/Logo";
import { CircleRing } from "@/components/art/CircleRing";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <header className="mx-auto w-full max-w-[1200px] px-5 pt-5 sm:px-8"><Link href="/" aria-label="Alajo home"><AlajoLogo size={26} /></Link></header>
      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col items-start justify-center gap-10 px-5 py-14 sm:px-8 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="num text-[15px] font-bold text-ember">404</p>
          <h1 className="wide mt-3 max-w-[14ch] text-[44px] leading-[1] text-ink sm:text-[64px]">This seat is empty.</h1>
          <p className="mt-4 max-w-[44ch] text-[16px] leading-relaxed text-ink-2">The link may be old, or the circle number may be wrong. Your circles and your money are where you left them.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/app" className="act act-orange">Go home</Link>
            <Link href="/circles" className="act act-line">Browse circles</Link>
          </div>
        </div>
        <div className="w-full max-w-[220px] md:max-w-[320px]">
          <CircleRing size={320} labels={false} seats={Array.from({ length: 8 }, (_, i) => ({ state: i === 2 ? "open" as const : i === 3 ? "next" as const : "collected" as const }))} />
        </div>
      </main>
    </div>
  );
}
