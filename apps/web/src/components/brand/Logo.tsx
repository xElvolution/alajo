import { arcPath } from "@/components/art/geometry";

/**
 * Alajo mark: eight seats as segments of one ring around the pot. The orange segment is the seat that collects
 * this round and steps round the ring (CSS .alajo-seg, off under reduced motion). Drawn in currentColor.
 */
export function AlajoMark({ size = 28, animated = true, className = "" }: { size?: number; animated?: boolean; className?: string }) {
  const n = 8;
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className={className}>
      {Array.from({ length: n }, (_, i) => (
        <path key={i} d={arcPath(16, 16, 11.5, 15, i, n, 9)} fill={!animated && i === 0 ? "var(--orange)" : "currentColor"}
          className={animated ? "alajo-seg" : undefined} style={animated ? { animationDelay: `${i * 0.8}s` } : undefined} />
      ))}
      <circle cx="16" cy="16" r="6.5" fill="var(--orange)" />
    </svg>
  );
}

export function AlajoLogo({ size = 28, animated = true }: { size?: number; animated?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 text-ink">
      <AlajoMark size={size} animated={animated} />
      <span className="wide text-[22px] leading-none">alajo</span>
    </span>
  );
}
