import type { MetadataRoute } from "next";
import { indexablePaths, siteUrl } from "@/lib/seo/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return indexablePaths.map((path) => ({ url: siteUrl(path) }));
}
