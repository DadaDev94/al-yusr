import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { messageAvecSite, whatsappLink } from "@/lib/whatsapp";
import { IconFleche, IconWhatsApp } from "./icons";

/** Bandeau final d'appel à l'inscription, avec contact WhatsApp. */
export function CtaBand({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const wa = whatsappLink(messageAvecSite(dict.whatsapp.message, lang));
  return (
    <section className="px-4 pb-20">
      <div className="motif-or relative mx-auto max-w-5xl overflow-hidden rounded-3xl bg-vert px-6 py-12 text-center text-creme shadow-xl md:px-16 md:py-16">
        <div aria-hidden className="pointer-events-none absolute -start-20 -bottom-24 h-72 w-72 rounded-full border border-or/20" />
        <h2 className="relative font-display text-3xl font-bold text-balance md:text-4xl">{dict.cta.title}</h2>
        <p className="relative mx-auto mt-4 max-w-2xl text-creme/85">{dict.cta.text}</p>
        <div className="relative mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href={`/${lang}/inscription`} className="btn-gold px-8! text-base">
            {dict.cta.button}
            <IconFleche className="h-4 w-4" />
          </Link>
          {wa && (
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-creme/30 px-6 py-3 font-semibold transition hover:border-or hover:text-or"
            >
              <IconWhatsApp className="h-5 w-5" />
              {dict.cta.whatsapp}
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
