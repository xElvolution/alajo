import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocPage } from "@/components/DocPage";
import { PAGES, findPage } from "@/content/registry";
import { BODIES } from "@/content/bodies";

export const dynamicParams = false;

export function generateStaticParams() {
  return PAGES.filter((p) => p.slug).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = findPage((await params).slug);
  return p ? { title: p.title, description: p.description } : {};
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const page = findPage((await params).slug);
  if (!page || !page.slug || !BODIES[page.slug]) notFound();
  const Body = BODIES[page.slug];
  return <DocPage page={page}><Body /></DocPage>;
}
