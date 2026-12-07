import { DEPLOYMENT, IS_LOCAL } from "@/lib/alajo/network";

/** Always visible: which chain the numbers come from. */
export function NetworkBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] font-semibold text-ink-2" title={DEPLOYMENT?.dataNote ?? "X Layer mainnet"}>
      <span className={`live-dot inline-block h-2 w-2 rounded-[2px] ${IS_LOCAL ? "bg-ember" : "bg-paid"}`} />
      <span className="hidden sm:inline">{DEPLOYMENT?.label ?? "X Layer"}</span>
      <span className="sm:hidden">{DEPLOYMENT?.short ?? "X Layer"}</span>
    </span>
  );
}
