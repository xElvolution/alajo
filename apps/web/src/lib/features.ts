import type { IconName } from "@/components/ui/icons";
import type { CircleView } from "@/lib/alajo/client";
import { DOCS_URL } from "@/lib/links";

/**
 * Every Alajo feature a member can open, in one list. Home shows seven of them (most used first) plus More;
 * the More page shows all of them. A feature that needs a circle is only offered when the member has one,
 * so there are never dead links.
 */
export type FeatureCtx = { due: CircleView | null; running: CircleView | null; any: CircleView | null; backed: CircleView | null };
export type Feature = {
  id: string;
  label: string;
  desc: string;
  icon: IconName;
  group: "Save" | "Your circle" | "Learn" | "Account";
  /** Where it goes, or null when it is not available right now. "wallet" opens the wallet sheet. */
  href: (c: FeatureCtx) => string | null;
  external?: boolean;
  /** Shown on More when the feature is not available. */
  needs?: string;
};

export const FEATURES: Feature[] = [
  { id: "pay", label: "Pay", desc: "Pay this round's share in the circle that is waiting on you.", icon: "pay", group: "Your circle", href: (c) => (c.due ? `/circle/${c.due.id}/contribute` : null), needs: "Shows when a payment is due" },
  { id: "circles", label: "Circles", desc: "Your circles, open seats and circles running now.", icon: "ring", group: "Save", href: () => "/circles" },
  { id: "start", label: "Start", desc: "Start a circle: amount, how often, how many seats.", icon: "plus", group: "Save", href: () => "/circles?start=1" },
  { id: "wallet", label: "Wallet", desc: "Your address, USDT0 balance and test funds.", icon: "wallet", group: "Account", href: () => "wallet" },
  { id: "order", label: "Order", desc: "Who collects when, projected by running the chip forward.", icon: "order", group: "Your circle", href: (c) => (c.any ? `/circle/${c.any.id}/order` : null), needs: "Join a circle first" },
  { id: "chip", label: "The chip", desc: "Ask the taped-out chip what it would decide.", icon: "chip", group: "Learn", href: () => "/chip" },
  { id: "record", label: "Record", desc: "Every payment, slash and payout in your circle.", icon: "record", group: "Your circle", href: (c) => (c.running ? `/circle/${c.running.id}/penalty` : null), needs: "Shows once your circle is running" },
  { id: "payout", label: "Payout", desc: "When the pot comes to you and how much, after the fee.", icon: "payout", group: "Your circle", href: (c) => (c.running ? `/circle/${c.running.id}/payout` : null), needs: "Shows once your circle is running" },
  { id: "backing", label: "Backing", desc: "Seats you back for family and friends: bond left, and paying a round for them.", icon: "backer", group: "Save", href: (c) => (c.backed ? `/circle/${c.backed.id}/back` : null), needs: "Opens from the link a member sends you" },
  { id: "guide", label: "Guide", desc: "How a circle works, in four short steps.", icon: "guide", group: "Learn", href: () => "/onboarding" },
  { id: "settings", label: "Settings", desc: "Theme, wallet and network.", icon: "settings", group: "Account", href: () => "/settings" },
  { id: "docs", label: "Docs", desc: "Rules, the chip, contracts and FAQ.", icon: "docs", group: "Learn", href: () => DOCS_URL, external: true },
];

export function featureCtx(list: CircleView[] | null | undefined): FeatureCtx {
  const mine = (list ?? []).filter((c) => c.me);
  const running = mine.filter((c) => c.phase === "running");
  return {
    due: running.find((c) => c.me && !c.me.paidThisRound) ?? null,
    running: running[0] ?? null,
    any: running[0] ?? mine[0] ?? null,
    backed: (list ?? []).find((c) => c.seats.some((s) => s.backedByMe)) ?? null,
  };
}
