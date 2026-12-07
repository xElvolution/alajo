"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AlajoLogo } from "@/components/brand/Logo";
import { NetworkBadge } from "./NetworkBadge";
import { WalletButton } from "./WalletButton";

export const NAV = [
  { href: "/app", label: "Home", icon: "home" },
  { href: "/circles", label: "Circles", icon: "ring" },
  { href: "/chip", label: "The chip", icon: "chip" },
] as const;

function Icon({ name }: { name: (typeof NAV)[number]["icon"] }) {
  const p = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (name === "home") return <svg {...p}><path d="M3.5 10.2 12 3.8l8.5 6.4V20h-5.5v-5.5h-6V20H3.5z" /></svg>;
  if (name === "ring") return <svg {...p}><path d="M12 3.5a8.5 8.5 0 0 1 7.4 4.3M20.4 12a8.5 8.5 0 0 1-4.2 7.4M12 20.5a8.5 8.5 0 0 1-7.4-4.3M3.6 12a8.5 8.5 0 0 1 4.2-7.4" /><circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none" /></svg>;
  return <svg {...p}><rect x="6.5" y="6.5" width="11" height="11" rx="1.5" /><path d="M10 3v3.5M14 3v3.5M10 17.5V21M14 17.5V21M3 10h3.5M3 14h3.5M17.5 10H21M17.5 14H21" /></svg>;
}

/**
 * Frame for the signed-in app: a plain bar with the mark, text nav with an orange rule under the current page,
 * the network and the wallet. On phones a docked tab bar with labels sits at the bottom, clear of the content.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const active = (href: string) => path === href || (href === "/circles" ? path.startsWith("/circle") : href !== "/app" && path.startsWith(href));
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-50 border-b border-line bg-paper">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-10">
            <Link href="/app" aria-label="Alajo home" className="shrink-0"><AlajoLogo size={28} /></Link>
            <nav className="hidden h-16 items-stretch gap-7 md:flex" aria-label="Sections">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined}
                  className={`relative flex items-center text-[15px] font-semibold transition-colors ${active(n.href) ? "text-ink" : "text-ink-2 hover:text-ink"}`}>
                  {n.label}
                  {active(n.href) && <span className="absolute inset-x-0 bottom-0 h-[3px] rounded-t-sm bg-orange" />}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex min-w-0 items-center gap-2.5">
            <NetworkBadge />
            <WalletButton />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1200px] px-4 pb-[calc(96px+env(safe-area-inset-bottom))] pt-6 sm:px-6 sm:pt-10 md:pb-20">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] md:hidden" aria-label="Main">
        <div className="grid grid-cols-3">
          {NAV.map((n) => {
            const on = active(n.href);
            return (
              <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined}
                className={`relative flex h-[64px] flex-col items-center justify-center gap-1 text-[12px] font-bold ${on ? "text-ink" : "text-ink-3"}`}>
                {on && <span className="absolute inset-x-8 top-0 h-[3px] rounded-b-sm bg-orange" />}
                <Icon name={n.icon} />
                {n.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
