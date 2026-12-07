"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AlajoLogo } from "@/components/brand/Logo";
import { Icon, type IconName } from "@/components/ui/icons";
import { NetworkBadge } from "./NetworkBadge";
import { WalletButton } from "./WalletButton";
import { PRELAUNCH } from "@/lib/alajo/network";

export const NAV: { href: string; label: string; icon: IconName }[] = [
  { href: "/app", label: "Home", icon: "home" },
  { href: "/circles", label: "Circles", icon: "ring" },
  { href: "/chip", label: "The chip", icon: "chip" },
  { href: "/more", label: "More", icon: "more" },
];

/**
 * Frame for the app: a plain bar with the mark, text nav with an orange rule under the current page,
 * the network, the wallet and settings. On phones a docked tab bar with labels sits at the bottom, clear of the content.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const active = (href: string) => path === href || (href === "/circles" ? path.startsWith("/circle") : href === "/more" ? path === "/settings" : href !== "/app" && path.startsWith(href));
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
            <Link href="/settings" aria-label="Settings" title="Settings" className={`hidden h-10 w-10 items-center justify-center rounded-[8px] border-[1.5px] transition-colors md:flex ${path === "/settings" ? "border-ink text-ink" : "border-line-2 text-ink-2 hover:border-ink hover:text-ink"}`}>
              <Icon name="settings" size={18} />
            </Link>
          </div>
        </div>
      </header>
      {PRELAUNCH && (
        <div className="border-b border-line bg-sand" role="note">
          <p className="mx-auto flex max-w-[1200px] items-start gap-2.5 px-4 py-2.5 text-[13.5px] leading-snug text-ink-2 sm:px-6">
            <span aria-hidden className="mt-[5px] inline-block h-2 w-2 shrink-0 rounded-[2px] bg-orange" />
            <span><b className="font-bold text-ink">Not live on X Layer yet.</b> You can look around. Circles open the moment the Alajo contract is deployed on mainnet.</span>
          </p>
        </div>
      )}
      <main className="mx-auto w-full max-w-[1200px] px-4 pb-[calc(96px+env(safe-area-inset-bottom))] pt-6 sm:px-6 sm:pt-10 md:pb-20">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] md:hidden" aria-label="Main">
        <div className="grid grid-cols-4">
          {NAV.map((n) => {
            const on = active(n.href);
            return (
              <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined}
                className={`relative flex h-[64px] flex-col items-center justify-center gap-1 text-[12px] font-bold ${on ? "text-ink" : "text-ink-3"}`}>
                {on && <span className="absolute inset-x-6 top-0 h-[3px] rounded-b-sm bg-orange" />}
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
