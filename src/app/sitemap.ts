import type { MetadataRoute } from "next";
import { contentPaths } from "@/lib/seo/content";
import { indexablePaths, siteUrl } from "@/lib/seo/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const paths = [...indexablePaths, ...(await contentPaths())];
  return paths.map((path) => ({ url: siteUrl(path) }));
}
