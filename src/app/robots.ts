import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/fr/admin", "/en/admin", "/ar/admin", "/fr/evaluation", "/en/evaluation", "/ar/evaluation", "/fr/espace", "/en/espace", "/ar/espace"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
