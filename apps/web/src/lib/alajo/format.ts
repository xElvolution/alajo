/** Token amounts are bigint in base units. USDT0 has 6 decimals. */
export function fmtToken(v: bigint, decimals = 6, dp = 2): string {
  const neg = v < 0n;
  const a = neg ? -v : v;
  const base = 10n ** BigInt(decimals);
  const whole = a / base;
  const frac = a % base;
  const scaled = Number(frac) / Number(base);
  const rounded = Math.round(scaled * 10 ** dp);
  const carry = rounded >= 10 ** dp ? 1n : 0n;
  const w = (whole + carry).toLocaleString("en-US");
  const f = dp > 0 ? "." + String(carry ? 0 : rounded).padStart(dp, "0") : "";
  return (neg ? "-" : "") + w + f;
}

export function parseToken(s: string, decimals = 6): bigint {
  const t = s.trim().replace(/,/g, "");
  if (!/^\d*(\.\d*)?$/.test(t) || t === "" || t === ".") throw new Error("Enter an amount");
  const [w, f = ""] = t.split(".");
  return BigInt(w || "0") * 10n ** BigInt(decimals) + BigInt((f + "0".repeat(decimals)).slice(0, decimals) || "0");
}

export const shortAddr = (a: string) => a.slice(0, 6) + "…" + a.slice(-4);

/** "2 days 4 hr", "3 hr 12 min", "45 sec" */
export function fmtDuration(secs: number): string {
  const s = Math.max(0, Math.floor(secs));
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d} day${d === 1 ? "" : "s"}${h ? ` ${h} hr` : ""}`;
  if (h > 0) return `${h} hr${m ? ` ${m} min` : ""}`;
  if (m > 0) return `${m} min`;
  return `${s} sec`;
}

export function fmtPeriod(secs: number): string {
  if (secs % 604800 === 0) { const w = secs / 604800; return w === 1 ? "weekly" : `every ${w} weeks`; }
  if (secs % 86400 === 0) { const d = secs / 86400; return d === 1 ? "daily" : `every ${d} days`; }
  return `every ${fmtDuration(secs)}`;
}

export const ordinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};
