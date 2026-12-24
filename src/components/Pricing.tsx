import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { economieTrio, formatPrix, formations, tarifs, type ZoneTarifaire } from "@/lib/catalog";
import { messageAvecSite, whatsappLink } from "@/lib/whatsapp";
import { PricingTabs, type PricingZone } from "./PricingTabs";
import { SectionHeading } from "./SectionHeading";
import { IconFleche, IconWhatsApp } from "./icons";

export function Pricing({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const p = dict.pricing;
  const wa = whatsappLink(messageAvecSite(dict.whatsapp.message, lang));

  // Montants mis en forme côté serveur : affichage identique au rendu et dans le navigateur.
  const zones: PricingZone[] = (["national", "diaspora"] as ZoneTarifaire[]).map((zone) => ({
    id: zone,
    label: p[zone],
    note: zone === "national" ? p.nationalNote : p.diasporaNote,
    saving: dict.formations.trioSaving.replace("{n}", formatPrix(economieTrio(zone), zone, lang)),
    rows: formations.map((f) => ({
      id: f,
      name: dict.formations.items[f].name,
      note: dict.formations.items[f].note,
      inscription: formatPrix(tarifs[f][zone].inscription, zone, lang),
      mensualite: formatPrix(tarifs[f][zone].mensualite, zone, lang),
    })),
  }));

  return (
    <section id="tarifs" aria-labelledby="tarifs-titre" className="motif-vert py-20">
      <div className="mx-auto max-w-4xl px-4">
        <SectionHeading id="tarifs-titre" eyebrow={p.eyebrow} title={p.title} subtitle={p.subtitle} />
        <PricingTabs
          zones={zones}
          labels={{
            tablist: p.tablist,
            formation: p.formation,
            registration: p.registration,
            monthly: p.monthly,
            perMonth: p.perMonth,
            trioBadge: p.trioBadge,
          }}
        />
        <p className="mt-5 text-center text-sm text-vert-texte/80">{p.payment}</p>
        <p className="mt-1 text-center text-xs text-vert-texte/70">{dict.form.slotsTimezone}</p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href={`/${lang}/inscription`} className="btn-primary">
            {dict.nav.inscription}
            <IconFleche className="h-4 w-4" />
          </Link>
          {wa && (
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-vert underline-offset-4 hover:underline"
            >
              <IconWhatsApp className="h-5 w-5 text-[#128C7E]" />
              {p.question} {p.ask}
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
