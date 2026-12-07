import { CHIP } from "@/lib/alajo/chip";
/**
 * The Alajo chip drawn as a datasheet package: inputs on the left pins, outputs on the right,
 * the 24 latches as a register on the die. Labels are the real signal groups of the taped-out netlist.
 */
const IN = [["op", "2 bits"], ["seat", "3 bits"], ["size", "3 bits"]];
const OUT = [["accepted", "1"], ["payout", "1"], ["recipient", "3"], ["slash", "8"], ["done", "1"], ["allPaid", "1"]];

export function ChipPackage({ tone = "night" }: { tone?: "night" | "orange" }) {
  const o = tone === "orange";
  const body = o ? "#ff7a2f" : "#241a14", fg = o ? "#1e1712" : "#faf3ea", dim = o ? "#36261b" : "#b3a395", off = o ? "rgba(30,23,18,0.16)" : "rgba(250,243,234,0.14)";
  const W = 460, H = 300, bx = 140, by = 30, bw = 180, bh = 240;
  const pinY = (i: number, n: number) => by + 30 + (i * (bh - 60)) / (n - 1);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ maxWidth: W }} role="img" aria-label="Chip package: 8 input bits on the left, 15 output bits on the right, 24 latches inside" className="text-ink">
      {IN.map(([n, b], i) => {
        const y = pinY(i, IN.length);
        return (
          <g key={n}>
            <line x1={bx - 46} y1={y} x2={bx} y2={y} stroke="currentColor" strokeWidth="2" />
            <rect x={bx - 52} y={y - 4} width="8" height="8" rx="1.5" fill="var(--orange)" />
            <text x={bx - 60} y={y - 2} textAnchor="end" fontSize="14" fontWeight="700" fill="var(--ink)" style={{ fontFamily: "var(--font-jetbrains)" }}>{n}</text>
            <text x={bx - 60} y={y + 14} textAnchor="end" fontSize="11.5" fill="var(--ink-3)" style={{ fontFamily: "var(--font-hanken)" }}>{b}</text>
          </g>
        );
      })}
      {OUT.map(([n, b], i) => {
        const y = pinY(i, OUT.length);
        return (
          <g key={n}>
            <line x1={bx + bw} y1={y} x2={bx + bw + 40} y2={y} stroke="currentColor" strokeWidth="2" />
            <rect x={bx + bw + 38} y={y - 4} width="8" height="8" rx="1.5" fill="currentColor" />
            <text x={bx + bw + 54} y={y + 4.5} fontSize="13" fontWeight="700" fill="var(--ink)" style={{ fontFamily: "var(--font-jetbrains)" }}>{n}<tspan fill="var(--ink-3)" fontWeight="500"> {b}</tspan></text>
          </g>
        );
      })}
      <rect x={bx} y={by} width={bw} height={bh} rx="10" fill={body} stroke="var(--line-2)" strokeWidth={o ? 0 : 1} />
      <g data-bg={body}>
      <circle cx={bx + 18} cy={by + 18} r="5" fill="none" stroke={fg} strokeOpacity=".5" strokeWidth="1.5" />
      <text x={bx + bw / 2} y={by + 52} textAnchor="middle" fontSize="22" fontWeight="800" fill={fg} style={{ fontFamily: "var(--font-archivo)", fontStretch: "112%", letterSpacing: "-0.03em" }}>alajo</text>
      <text x={bx + bw / 2} y={by + 72} textAnchor="middle" fontSize="11.5" fill={dim} style={{ fontFamily: "var(--font-jetbrains)" }}>{CHIP.nand} NAND · {CHIP.latch} LATCH</text>
      {Array.from({ length: 3 }, (_, r) => Array.from({ length: 8 }, (_, i) => (
        <rect key={`${r}-${i}`} x={bx + 22 + i * 17.5} y={by + 104 + r * 24} width="13" height="16" rx="2"
          fill={r === 0 && i < 2 ? (o ? "#1e1712" : "#ff7a2f") : r === 2 && i < 5 ? (o ? "#0d5a31" : "#5fd08f") : r === 1 && i === 2 ? (o ? "#8f0f22" : "#ff8190") : off} />
      )))}
      <text x={bx + bw / 2} y={by + 200} textAnchor="middle" fontSize="11.5" fill={dim} style={{ fontFamily: "var(--font-hanken)" }}>collected · moved back · paid</text>
      <text x={bx + bw / 2} y={by + 222} textAnchor="middle" fontSize="11.5" fill={dim} style={{ fontFamily: "var(--font-jetbrains)" }}>TAP-02 · X Layer</text>
      </g>
    </svg>
  );
}
