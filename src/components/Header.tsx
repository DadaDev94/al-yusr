import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { HeaderClient } from "./HeaderClient";

export function Header({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  return (
    <HeaderClient
      lang={lang}
      brandArabic={dict.brand.arabic}
      links={[
        { href: `/${lang}`, label: dict.nav.home },
        { href: `/${lang}/formations`, label: dict.nav.formations },
        { href: `/${lang}/evaluation`, label: dict.nav.evaluation },
      ]}
      cta={{ href: `/${lang}/inscription`, label: dict.nav.inscription }}
      labels={{ language: dict.nav.language, menu: dict.nav.menu, close: dict.nav.close }}
    />
  );
}
