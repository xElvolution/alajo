import { DEPLOYMENT, IS_LOCAL, PRELAUNCH } from "@/lib/alajo/network";

/** Always visible: which chain the numbers come from. */
export function NetworkBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] font-semibold text-ink-2" title={DEPLOYMENT?.dataNote ?? (PRELAUNCH ? "Not live on X Layer mainnet yet" : "X Layer mainnet")}>
      <span className={"live-dot inline-block h-2 w-2 rounded-[2px] " + (IS_LOCAL ? "bg-ember" : PRELAUNCH ? "bg-ink-3" : "bg-paid")} />
      <span className="hidden sm:inline">{DEPLOYMENT?.label ?? (PRELAUNCH ? "X Layer, not live yet" : "X Layer")}</span>
      <span className="sm:hidden">{DEPLOYMENT?.short ?? (PRELAUNCH ? "Not live" : "X Layer")}</span>
    </span>
  );
}
