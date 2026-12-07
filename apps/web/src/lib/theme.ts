export const THEME_KEY = "alajo.theme";
export type ThemePref = "light" | "dark" | "system";

/** Runs before first paint (inlined in <head>): applies the saved theme so the app never flashes the wrong one. */
export const themeScript = `(function(){try{var p=localStorage.getItem("${THEME_KEY}");if(p!=="light"&&p!=="dark")p="system";var d=p==="dark"||(p==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);var e=document.documentElement;e.dataset.theme=d?"dark":"light";e.dataset.themePref=p;e.style.colorScheme=d?"dark":"light";}catch(_){}})()`;

export function applyTheme(pref: ThemePref) {
  const dark = pref === "dark" || (pref === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  const e = document.documentElement;
  e.dataset.theme = dark ? "dark" : "light";
  e.dataset.themePref = pref;
  e.style.colorScheme = dark ? "dark" : "light";
}

export function readThemePref(): ThemePref {
  const v = window.localStorage.getItem(THEME_KEY);
  return v === "light" || v === "dark" ? v : "system";
}

export function saveThemePref(v: ThemePref) {
  if (v === "system") window.localStorage.removeItem(THEME_KEY); else window.localStorage.setItem(THEME_KEY, v);
  applyTheme(v);
}
