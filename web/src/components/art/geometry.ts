/** SVG path for segment i of an n-segment ring between radii r0 and r1, with a gap in degrees between segments. */
export function arcPath(cx: number, cy: number, r0: number, r1: number, i: number, n: number, gapDeg = 6): string {
  const span = 360 / n;
  const a0 = ((i * span - 90 + gapDeg / 2) * Math.PI) / 180;
  const a1 = (((i + 1) * span - 90 - gapDeg / 2) * Math.PI) / 180;
  const p = (r: number, a: number) => `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  const large = span - gapDeg > 180 ? 1 : 0;
  return `M ${p(r1, a0)} A ${r1} ${r1} 0 ${large} 1 ${p(r1, a1)} L ${p(r0, a1)} A ${r0} ${r0} 0 ${large} 0 ${p(r0, a0)} Z`;
}

/** Midpoint of segment i, at radius r. */
export function segMid(cx: number, cy: number, r: number, i: number, n: number) {
  const a = (((i + 0.5) * 360) / n - 90) * (Math.PI / 180);
  return { x: Math.round((cx + r * Math.cos(a)) * 100) / 100, y: Math.round((cy + r * Math.sin(a)) * 100) / 100 };
}
