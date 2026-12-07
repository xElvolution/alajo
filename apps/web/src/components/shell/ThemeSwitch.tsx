"use client";
import { useEffect, useState } from "react";
import { applyTheme, readThemePref, saveThemePref, type ThemePref } from "@/lib/theme";
import { cx } from "@/components/ui/kit";

const OPTS: { v: ThemePref; label: string; icon: React.ReactNode }[] = [
  { v: "light", label: "Light", icon: <path d="M12 4V2.5M12 21.5V20M4 12H2.5M21.5 12H20M6.3 6.3 5.2 5.2M18.8 18.8l-1.1-1.1M6.3 17.7l-1.1 1.1M18.8 5.2l-1.1 1.1M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z" /> },
  { v: "dark", label: "Dark", icon: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" /> },
  { v: "system", label: "System", icon: <><rect x="3" y="4.5" width="18" height="12" rx="2" /><path d="M8.5 20h7M12 16.5V20" /></> },
];

/** Keeps "system" in step with the device while the app is open. Mounted once in Providers. */
export function ThemeSync() {
  useEffect(() => {
    const m = window.matchMedia("(prefers-color-scheme: dark)");
    const on = () => { if (readThemePref() === "system") applyTheme("system"); };
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return null;
}

/** Light, dark or follow the device. Compact shows icons only; full shows labels. */
export function ThemeSwitch({ full, className = "" }: { full?: boolean; className?: string }) {
  const [pref, setPref] = useState<ThemePref>("system");
  useEffect(() => setPref(readThemePref()), []);
  return (
    <div role="radiogroup" aria-label="Theme" className={cx("inline-flex items-center gap-1 rounded-[10px] bg-sand p-1", full && "grid w-full grid-cols-3", className)}>
      {OPTS.map((o) => (
        <button key={o.v} role="radio" aria-checked={pref === o.v} aria-label={o.label} title={o.label} onClick={() => { setPref(o.v); saveThemePref(o.v); }}
          className={cx("flex items-center justify-center gap-2 rounded-[7px] text-[14px] font-bold transition-colors", full ? "h-11" : "h-8 w-8",
            pref === o.v ? "bg-card text-ink shadow-[0_1px_2px_rgba(30,23,18,0.12)]" : "text-ink-2 hover:text-ink")}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{o.icon}</svg>
          {full && o.label}
        </button>
      ))}
    </div>
  );
}
