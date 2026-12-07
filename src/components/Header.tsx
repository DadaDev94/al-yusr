import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { LanguageSwitcher } from "./LanguageSwitcher";

export function Header({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const links = [
    { href: `/${lang}`, label: dict.nav.home },
    { href: `/${lang}/formations`, label: dict.nav.formations },
    { href: `/${lang}/evaluation`, label: dict.nav.evaluation },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-or/30 bg-creme/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
        <Link href={`/${lang}`} className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-symbol.svg" alt="" className="h-11 w-11" />
          <span className="leading-tight">
            <span className="block font-display text-xl font-bold text-vert">Al-Yusr</span>
            <span className="block font-arabic text-xs text-vert-texte/80">{dict.brand.arabic}</span>
          </span>
        </Link>

        <nav className="ms-auto hidden items-center gap-6 text-sm font-medium md:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="transition hover:text-or-fonce">
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ms-auto flex items-center gap-3 md:ms-0">
          <LanguageSwitcher current={lang} label={dict.nav.language} />
          <span className="hidden sm:block">
            <Link href={`/${lang}/inscription`} className="btn-primary px-4! py-2! text-sm">
              {dict.nav.inscription}
            </Link>
          </span>
        </div>
      </div>

      <nav className="flex items-center justify-center gap-4 border-t border-or/20 py-2 text-sm md:hidden">
        {links.map((l) => (
          <Link key={l.href} href={l.href}>
            {l.label}
          </Link>
        ))}
        <Link href={`/${lang}/inscription`} className="rounded-full bg-vert px-3 py-1 font-semibold text-creme sm:hidden">
          {dict.nav.inscription}
        </Link>
      </nav>
    </header>
  );
}
