import type { ReactNode } from "react";
import { CircleRing } from "@/components/art/CircleRing";

/** "You cannot do this here yet": a quiet ring, one line, the reason, one way forward. */
export function Need({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-[520px] flex-col items-center py-6 text-center sm:py-10">
      <div className="w-[120px]"><CircleRing size={120} labels={false} seats={Array.from({ length: 6 }, (_, i) => ({ state: i === 0 ? "next" : "plain" }))} /></div>
      <h2 className="wide mt-6 text-[28px] text-ink sm:text-[32px]">{title}</h2>
      <p className="mt-2 text-[15.5px] text-ink-2">{body}</p>
      {action && <div className="mt-7">{action}</div>}
    </div>
  );
}
