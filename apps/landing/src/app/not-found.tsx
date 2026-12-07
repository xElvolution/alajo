import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";

export default function NotFound() {
  return (
    <div className="min-h-dvh bg-paper">
      <SiteHeader />
      <main className="mx-auto max-w-[1200px] px-5 py-24 sm:px-8">
        <h1 className="wide text-[44px] text-ink sm:text-[64px]">Page not found</h1>
        <p className="mt-4 text-[16px] text-ink-2">That page does not exist.</p>
        <Link href="/" className="btn btn-ink mt-8">Back to Alajo</Link>
      </main>
    </div>
  );
}
