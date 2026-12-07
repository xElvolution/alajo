import Link from "next/link";
import { AlajoLogo } from "./Logo";
import { APP_URL, DOCS_URL } from "@/lib/links";
import { ThemeSwitch } from "./ThemeSwitch";

export function SiteFooter() {
  const col = "flex flex-col gap-2.5 text-[14px]";
  const a = "text-ink-2 transition-colors hover:text-ink";
  return (
    <footer className="border-t border-line">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_3fr]">
        <div>
          <AlajoLogo size={24} animated={false} />
          <p className="mt-4 max-w-[34ch] text-[14px] leading-relaxed text-ink-2">Rotating savings circles on X Layer. The rules run in a TapeOut chip; the contract only holds the money.</p>
        </div>
        <div className="grid grid-cols-3 gap-x-4 gap-y-8 sm:gap-x-8">
        <div className={col}>
          <span className="font-bold text-ink">Product</span>
          <a className={a} href={APP_URL + "/app"}>Open the app</a>
          <a className={a} href={APP_URL + "/circles"}>Open seats</a>
          <a className={a} href={APP_URL + "/chip"}>Ask the chip</a>
        </div>
        <div className={col}>
          <span className="font-bold text-ink">Learn</span>
          <Link className={a} href="/#how">How a circle works</Link>
          <Link className={a} href="/#faq">FAQ</Link>
          <a className={a} href={DOCS_URL}>Documentation</a>
        </div>
        <div className={col}>
          <span className="font-bold text-ink">Alajo</span>
          <Link className={a} href="/team">Team</Link>
          <a className={a} href={DOCS_URL + "/contracts"}>Contracts</a>
        </div>
        </div>
      </div>
      <div className="mx-auto flex max-w-[1200px] flex-wrap justify-between gap-3 border-t border-line px-5 py-6 text-[13px] text-ink-3 sm:px-8">
        <span>TapeOut chip on X Layer · paid in USDT0 · 0.5% fee on each pot</span>
        <span>Not financial advice. Only save with people you trust to pay.</span>
        <div className="flex w-full items-center justify-between gap-3 pt-2 sm:ml-auto sm:w-auto sm:justify-start sm:gap-4 sm:pt-0">
          <span className="text-[13px] font-semibold text-ink-2">Theme</span>
          <ThemeSwitch />
        </div>
      </div>
    </footer>
  );
}
