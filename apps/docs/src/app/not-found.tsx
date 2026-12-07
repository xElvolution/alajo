import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-16 lg:pl-10">
      <h1 className="text-[30px] font-semibold text-text">Page not found</h1>
      <p className="mt-3 text-text-2">That page is not in the docs.</p>
      <Link href="/" className="mt-6 inline-block text-link underline underline-offset-4">Back to the overview</Link>
    </div>
  );
}
