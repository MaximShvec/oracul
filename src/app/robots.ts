import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo/site";

export default function robots(): MetadataRoute.Robots {
  return {
    // Экраны приложения не запрещаем: иначе робот не увидит на них noindex.
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/ingest/"] },
    sitemap: siteUrl("/sitemap.xml"),
  };
}
