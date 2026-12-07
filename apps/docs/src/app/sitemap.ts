import type { MetadataRoute } from "next";
import { PAGES } from "@/content/registry";
import { DOCS_URL } from "@/lib/links";

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((p) => ({ url: p.slug ? DOCS_URL + "/" + p.slug : DOCS_URL }));
}
