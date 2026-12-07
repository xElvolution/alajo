/** Line icons for Alajo navigation, drawn on a 24 grid at 1.9 stroke. */
export type IconName = "home" | "ring" | "chip" | "more" | "plus" | "wallet" | "pay" | "order" | "record" | "guide" | "settings" | "docs" | "payout" | "seat" | "backer";

const PATHS: Record<IconName, React.ReactNode> = {
  home: <path d="M3.5 10.2 12 3.8l8.5 6.4V20h-5.5v-5.5h-6V20H3.5z" />,
  ring: <><path d="M12 3.5a8.5 8.5 0 0 1 7.4 4.3M20.4 12a8.5 8.5 0 0 1-4.2 7.4M12 20.5a8.5 8.5 0 0 1-7.4-4.3M3.6 12a8.5 8.5 0 0 1 4.2-7.4" /><circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none" /></>,
  chip: <><rect x="6.5" y="6.5" width="11" height="11" rx="1.5" /><path d="M10 3v3.5M14 3v3.5M10 17.5V21M14 17.5V21M3 10h3.5M3 14h3.5M17.5 10H21M17.5 14H21" /></>,
  more: <><rect x="4" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" /></>,
  plus: <><circle cx="12" cy="12" r="8.5" /><path d="M12 8v8M8 12h8" /></>,
  wallet: <><path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3" /><rect x="4" y="8" width="16.5" height="11" rx="2" /><path d="M16 13.5h1.5" /></>,
  pay: <><path d="M12 4v10M7.5 9.5 12 14l4.5-4.5" /><path d="M4.5 18.5h15" /></>,
  order: <><path d="M8 6h11M8 12h11M8 18h11" /><path d="M4 6h.5M4 12h.5M4 18h.5" /></>,
  record: <><rect x="4.5" y="4" width="15" height="16" rx="2" /><path d="M8 9h8M8 13h8M8 17h4" /></>,
  guide: <><circle cx="12" cy="12" r="8.5" /><path d="M9.6 9.3a2.5 2.5 0 1 1 3.4 2.4c-.7.3-1 .8-1 1.5v.3M12 16.6v.2" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M6 18l1.4-1.4M16.6 7.4 18 6" /></>,
  docs: <><path d="M6 3.5h8.5L19 8v12.5H6z" /><path d="M14 3.5V8h5M9 12.5h6M9 16h6" /></>,
  payout: <><path d="M12 20V10M7.5 14.5 12 10l4.5 4.5" /><path d="M4.5 5.5h15" /></>,
  seat: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" /></>,
  backer: <><circle cx="9" cy="8" r="3" /><path d="M3.5 19.5c.7-3.1 2.8-4.8 5.5-4.8s4.8 1.7 5.5 4.8" /><path d="M16.5 5.5a2.7 2.7 0 0 1 0 5.2M18 14.9c1.3.7 2.1 2.2 2.5 4.6" /></>,
};

export function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {PATHS[name]}
    </svg>
  );
}
