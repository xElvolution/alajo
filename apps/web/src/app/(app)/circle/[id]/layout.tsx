"use client";
import { use } from "react";
import { CircleProvider, useCircleCtx } from "@/components/circle/CircleContext";
import { CircleHeader } from "@/components/circle/CircleHeader";
import { Need } from "@/components/circle/Need";
import { ButtonLink } from "@/components/ui/kit";
import { PRELAUNCH } from "@/lib/alajo/network";

function Frame({ children }: { children: React.ReactNode }) {
  const { circle, loading, error } = useCircleCtx();
  if (!circle && !loading) {
    return PRELAUNCH ? (
      <Need title="No circles on X Layer yet"
        body="Alajo's contract is not deployed on X Layer mainnet yet, so there is no circle at this address. Circles open the moment it is live."
        action={<ButtonLink href="/circles">See circles</ButtonLink>} />
    ) : (
      <Need title="This circle does not exist" body={error ?? "Check the link, or pick a circle from the list."} action={<ButtonLink href="/circles">See circles</ButtonLink>} />
    );
  }
  return (
    <>
      <CircleHeader />
      {children}
    </>
  );
}

export default function CircleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const n = /^\d+$/.test(id) ? BigInt(id) : 0n;
  return (
    <CircleProvider id={n}>
      <Frame>{children}</Frame>
    </CircleProvider>
  );
}
