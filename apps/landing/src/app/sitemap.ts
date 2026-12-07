import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/links";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/team"].map((p) => ({ url: SITE_URL + p }));
}
