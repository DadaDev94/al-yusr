import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { formations } from "@/lib/catalog";
import { formatPhone, messageAvecSite, whatsappLink } from "@/lib/whatsapp";
import { IconWhatsApp } from "./icons";

export function Footer({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const wa = whatsappLink(messageAvecSite(dict.whatsapp.message, lang));
  const phone = formatPhone();
  const titre = "font-display text-sm font-semibold tracking-wide text-or";
  const lien = "transition hover:text-or";

  return (
    <footer className="motif-or relative bg-vert-fonce text-creme/85">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1.3fr_1.2fr]">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-blanc.png" alt="Institut Islamique Al-Yusr" width={239} height={310} className="h-28 w-auto" />
          <p className="mt-4 max-w-xs text-sm">{dict.footer.tagline}</p>
        </div>

        <nav aria-label={dict.footer.navigation}>
          <h2 className={titre}>{dict.footer.navigation}</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link href={`/${lang}`} className={lien}>{dict.nav.home}</Link></li>
            <li><Link href={`/${lang}/formations`} className={lien}>{dict.nav.formations}</Link></li>
            <li><Link href={`/${lang}/evaluation`} className={lien}>{dict.nav.evaluation}</Link></li>
            <li><Link href={`/${lang}/inscription`} className={lien}>{dict.nav.inscription}</Link></li>
            <li><Link href={`/${lang}#tarifs`} className={lien}>{dict.pricing.title}</Link></li>
            <li><Link href={`/${lang}/espace`} className={lien}>{dict.nav.espace}</Link></li>
          </ul>
        </nav>

        <nav aria-label={dict.footer.formations}>
          <h2 className={titre}>{dict.footer.formations}</h2>
          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm sm:grid-cols-1 lg:grid-cols-2">
            {formations.map((f) => (
              <li key={f}>
                <Link href={`/${lang}/inscription?formation=${f}`} className={lien}>
                  {dict.formations.items[f].name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className={titre}>{dict.footer.contactTitle}</h2>
          {wa && (
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-3 rounded-full border border-creme/20 px-4 py-2.5 text-sm font-semibold transition hover:border-or hover:text-or"
            >
              <IconWhatsApp className="h-5 w-5 text-[#25D366]" />
              <span dir="ltr">{phone}</span>
            </a>
          )}
          <p className="mt-4 text-sm text-creme/70">{dict.footer.payment}</p>
        </div>
      </div>

      <div className="border-t border-creme/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-creme/65 sm:flex-row sm:items-center sm:justify-between">
          <p>© {process.env.BUILD_YEAR} Institut Islamique Al-Yusr. {dict.footer.rights}</p>
          <p className="flex gap-4">
            <span>{dict.footer.legal}</span>
            <Link href={`/${lang}/confidentialite`} className="hover:text-or">{dict.footer.privacy}</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
