import type { MetadataRoute } from "next";
import { APP_URL } from "@/lib/links";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/app", "/circles", "/chip", "/onboarding"].map((p) => ({ url: APP_URL + p }));
}
