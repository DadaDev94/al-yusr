import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { whatsappLink } from "@/lib/whatsapp";

export function Footer({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const wa = whatsappLink(dict.whatsapp.message);
  return (
    <footer className="bg-vert text-creme">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-symbol.svg" alt="" className="h-14 w-14 rounded-full bg-creme p-1" />
          <div>
            <p className="font-display text-2xl font-bold text-or">Al-Yusr</p>
            <p className="font-arabic text-sm">{dict.brand.arabic}</p>
          </div>
        </div>
        <ul className="space-y-2 text-sm">
          <li><Link href={`/${lang}/formations`} className="hover:text-or">{dict.nav.formations}</Link></li>
          <li><Link href={`/${lang}/inscription`} className="hover:text-or">{dict.nav.inscription}</Link></li>
          <li><Link href={`/${lang}/evaluation`} className="hover:text-or">{dict.nav.evaluation}</Link></li>
        </ul>
        <ul className="space-y-2 text-sm">
          {wa && (
            <li><a href={wa} target="_blank" rel="noopener noreferrer" className="hover:text-or">{dict.footer.contact} · WhatsApp</a></li>
          )}
          <li className="opacity-70">{dict.footer.legal}</li>
          <li className="opacity-70">{dict.footer.privacy}</li>
        </ul>
      </div>
      <p className="border-t border-or/20 py-4 text-center text-xs opacity-70">
        © 2026 {dict.meta.title}. {dict.footer.rights}
      </p>
    </footer>
  );
}
