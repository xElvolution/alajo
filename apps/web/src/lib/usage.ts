/** Counts taps on Home and More features on this device, so Home can put the most used first. */
const KEY = "alajo.taps";

export function readUsage(): Record<string, number> {
  try { const v = JSON.parse(window.localStorage.getItem(KEY) || "{}"); return v && typeof v === "object" ? v : {}; } catch { return {}; }
}

export function bumpUsage(id: string) {
  try { const u = readUsage(); u[id] = (u[id] ?? 0) + 1; window.localStorage.setItem(KEY, JSON.stringify(u)); } catch { /* storage full or blocked: ordering falls back to default */ }
}
