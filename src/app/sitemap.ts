import type { MetadataRoute } from "next";
import { locales } from "@/i18n/config";
import { SITE_URL } from "@/lib/site";

const pages = ["", "/formations", "/inscription", "/confidentialite"];

export default function sitemap(): MetadataRoute.Sitemap {
  return pages.flatMap((page) =>
    locales.map((lang) => ({
      url: `${SITE_URL}/${lang}${page}`,
      alternates: { languages: Object.fromEntries(locales.map((l) => [l, `${SITE_URL}/${l}${page}`])) },
      changeFrequency: "weekly" as const,
      priority: page === "" ? 1 : 0.8,
    })),
  );
}
