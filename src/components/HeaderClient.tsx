"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Locale } from "@/i18n/config";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { IconFermer, IconMenu } from "./icons";

type NavLink = { href: string; label: string };
type Props = {
  lang: Locale;
  brandArabic: string;
  links: NavLink[];
  cta: NavLink;
  labels: { language: string; menu: string; close: string };
};

export function HeaderClient({ lang, brandArabic, links, cta, labels }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Ombre discrète dès que la page défile.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Le menu mobile se referme à chaque changement de page.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  // Échap ferme le menu mobile.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Sur la page d'inscription, le bouton « Je m'inscris » ne mène nulle part : il est masqué.
  const surCta = pathname === cta.href;
  const isActive = (href: string) => (href === `/${lang}` ? pathname === href : pathname.startsWith(href));

  return (
    <header
      className={`sticky top-0 z-40 border-b bg-creme/95 backdrop-blur transition-shadow duration-300 ${
        scrolled ? "border-or/30 shadow-[0_6px_20px_-12px_rgb(21_63_52/0.35)]" : "border-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-2 sm:py-3">
        <Link href={`/${lang}`} className="flex shrink-0 items-center gap-3" aria-label="Al-Yusr">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-symbol.svg" alt="" width={48} height={48} className="h-10 w-10 sm:h-12 sm:w-12" />
          <span className="leading-tight">
            <span className="block font-display text-lg font-bold text-vert sm:text-xl">Al-Yusr</span>
            <span className="block font-arabic text-xs text-vert-texte/80">{brandArabic}</span>
          </span>
        </Link>

        <nav aria-label="Navigation principale" className="ms-auto hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={isActive(l.href) ? "page" : undefined}
              className={`relative rounded-full px-4 py-2 text-sm font-medium transition hover:bg-vert/5 ${
                isActive(l.href) ? "text-vert after:absolute after:inset-x-4 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-or" : "text-vert-texte/85"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ms-auto flex items-center gap-2 md:ms-2">
          <span className="hidden sm:block">
            <LanguageSwitcher current={lang} label={labels.language} />
          </span>
          {!surCta && (
            <Link href={cta.href} className="btn-primary hidden px-5! py-2.5! text-sm sm:inline-flex">
              {cta.label}
            </Link>
          )}
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="menu-mobile"
            aria-label={open ? labels.close : labels.menu}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-vert/15 bg-white text-vert md:hidden"
          >
            {open ? <IconFermer className="h-5 w-5" /> : <IconMenu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <div id="menu-mobile" hidden={!open} className="border-t border-or/25 bg-creme md:hidden">
        <nav aria-label="Navigation mobile" className="mx-auto flex max-w-6xl flex-col px-4 py-3">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={isActive(l.href) ? "page" : undefined}
              className={`flex items-center justify-between rounded-xl px-3 py-3.5 text-base font-medium ${
                isActive(l.href) ? "bg-white text-vert" : "text-vert-texte"
              }`}
            >
              {l.label}
              {isActive(l.href) && <span className="losange text-[0.55rem] text-or" />}
            </Link>
          ))}
          <div className="mt-3 flex items-center gap-3 border-t border-or/20 pt-4">
            <LanguageSwitcher current={lang} label={labels.language} />
            {!surCta && (
              <Link href={cta.href} className="btn-primary flex-1">
                {cta.label}
              </Link>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
