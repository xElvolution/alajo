"use client";
import { useEffect, useState } from "react";
import { THEME_KEY, applyTheme, type ThemePref } from "@/lib/theme";

const OPTS: { v: ThemePref; label: string; icon: React.ReactNode }[] = [
  { v: "light", label: "Light", icon: <path d="M12 4V2.5M12 21.5V20M4 12H2.5M21.5 12H20M6.3 6.3 5.2 5.2M18.8 18.8l-1.1-1.1M6.3 17.7l-1.1 1.1M18.8 5.2l-1.1 1.1M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z" /> },
  { v: "dark", label: "Dark", icon: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" /> },
  { v: "system", label: "System", icon: <><rect x="3" y="4.5" width="18" height="12" rx="2" /><path d="M8.5 20h7M12 16.5V20" /></> },
];

/** Light, dark or follow the device. Saved on this device and applied before paint on the next visit. */
export function ThemeSwitch({ className = "" }: { className?: string }) {
  const [pref, setPref] = useState<ThemePref>("system");
  useEffect(() => {
    const saved = window.localStorage.getItem(THEME_KEY);
    setPref(saved === "light" || saved === "dark" ? saved : "system");
  }, []);
  useEffect(() => {
    if (pref !== "system") return;
    const m = window.matchMedia("(prefers-color-scheme: dark)");
    const on = () => applyTheme("system");
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, [pref]);
  const pick = (v: ThemePref) => {
    setPref(v);
    if (v === "system") window.localStorage.removeItem(THEME_KEY); else window.localStorage.setItem(THEME_KEY, v);
    applyTheme(v);
  };
  return (
    <div role="radiogroup" aria-label="Theme" className={`inline-flex items-center gap-0.5 rounded-[9px] border border-line-2 p-0.5 ${className}`}>
      {OPTS.map((o) => (
        <button key={o.v} role="radio" aria-checked={pref === o.v} aria-label={o.label} title={o.label} onClick={() => pick(o.v)}
          className={`flex h-8 w-8 items-center justify-center rounded-[7px] transition-colors ${pref === o.v ? "bg-ink text-paper" : "text-ink-2 hover:text-ink"}`}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{o.icon}</svg>
        </button>
      ))}
    </div>
  );
}
