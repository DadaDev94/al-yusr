import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import {
  categorie,
  economieTrio,
  formatPrix,
  formations,
  requiresAdmission,
  testParInstitut,
  requiresEvaluation,
  tarifs,
  trioModules,
  type FormationId,
} from "@/lib/catalog";
import { messageAvecSite, whatsappLink } from "@/lib/whatsapp";
import { IconCheck, IconEvaluation, IconFleche } from "./icons";

type Props = { lang: Locale; dict: Dictionary; detailed?: boolean };

/** Montant dans les deux zones : « 15 000 FCFA · 25 € » (Sénégal · international). */
function Mensualites({ id, lang, quoi = "mensualite" }: { id: FormationId; lang: Locale; quoi?: "mensualite" | "inscription" }) {
  return (
    <span dir="ltr" className="whitespace-nowrap">
      {formatPrix(tarifs[id].national[quoi], "national", lang)} · {formatPrix(tarifs[id].diaspora[quoi], "diaspora", lang)}
    </span>
  );
}

/** Lien WhatsApp avec un message qui nomme la formation (pages détaillées). */
function QuestionWhatsApp({ nom, lang, dict, className }: { nom: string; lang: Locale; dict: Dictionary; className: string }) {
  const href = whatsappLink(messageAvecSite(dict.whatsapp.messageFormation.replace("{formation}", nom), lang, "/formations"));
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {dict.whatsapp.question}
    </a>
  );
}

/** Badge « test » : évaluation de lecture, test de niveau par l'Institut ou admission sur test. */
function BadgeTest({ id, dict, sombre = false }: { id: FormationId; dict: Dictionary; sombre?: boolean }) {
  const label = requiresAdmission.includes(id)
    ? dict.formations.admissionRequired
    : requiresEvaluation.includes(id) || testParInstitut.includes(id)
      ? dict.formations.evaluationRequired
      : null;
  if (!label) return null;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
        sombre ? "bg-or/20 text-or" : "bg-or-clair text-or-texte"
      }`}
    >
      <IconEvaluation className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}

export function FormationCards({ lang, dict, detailed = false }: Props) {
  const fd = dict.formations;
  const trio = fd.items.trio;
  const autres = formations.filter((f) => f !== "trio");
  const economie = fd.trioSaving.replace(
    "{n}",
    `${formatPrix(economieTrio("national"), "national", lang)} / ${formatPrix(economieTrio("diaspora"), "diaspora", lang)}`,
  );

  return (
    <div className="space-y-6">
      {/* Les neuf autres formations : même structure pour toutes les cartes */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {autres.map((id) => {
          const f = fd.items[id];
          return (
            <article key={id} className="carte carte-survol flex flex-col p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-vert-clair px-2.5 py-1 text-xs font-semibold text-vert">
                  <span className="losange text-[0.4rem] text-or-fonce" />
                  {fd.categories[categorie[id]]}
                </span>
                <BadgeTest id={id} dict={dict} />
              </div>
              <h3 className="mt-4 font-display text-xl font-bold text-vert">{f.name}</h3>
              {f.note && <p className="text-sm text-or-texte">{f.note}</p>}
              <p className="mt-2 text-sm leading-relaxed text-vert-texte/85">{f.short}</p>

              {detailed && (
                <div className="mt-4 rounded-xl bg-creme p-4 text-sm">
                  <p className="font-semibold text-vert">{fd.forYou}</p>
                  <p className="mt-1">{f.forYou}</p>
                  {requiresEvaluation.includes(id) && id !== "lecture_coranique" && <p className="mt-2 text-xs opacity-75">{fd.levels}</p>}
                </div>
              )}

              <div className="mt-auto pt-5">
                <p className="border-t border-vert/10 pt-4 text-sm">
                  <span className="font-display font-bold text-vert">
                    <Mensualites id={id} lang={lang} />
                  </span>{" "}
                  <span className="text-vert-texte/70">{fd.perMonth}</span>
                  <span className="mt-1 block text-xs text-vert-texte/70">
                    {dict.pricing.registration}{lang === "fr" ? " : " : ": "}<Mensualites id={id} lang={lang} quoi="inscription" />
                  </span>
                </p>
                <Link
                  href={`/${lang}/inscription?formation=${id}`}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full border border-vert/20 px-5 py-2.5 text-sm font-semibold text-vert transition hover:border-vert hover:bg-vert hover:text-creme"
                >
                  {dict.nav.inscription}
                  <IconFleche className="h-4 w-4" />
                </Link>
                {detailed && (
                  <QuestionWhatsApp nom={f.name} lang={lang} dict={dict} className="mt-3 block text-center text-xs font-medium text-vert underline-offset-4 hover:underline" />
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Offre groupée, présentée après toutes les formations */}
      <article className="motif-or relative overflow-hidden rounded-3xl bg-vert p-6 text-creme shadow-xl md:p-10">
        <div className="grid gap-8 md:grid-cols-[1.3fr_1fr] md:items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-or px-3 py-1 text-xs font-bold text-vert">
              <span className="losange text-[0.45rem]" />
              {fd.categories.groupe}
            </span>
            <h3 className="mt-4 font-display text-3xl font-bold text-or md:text-4xl">{trio.name}</h3>
            <p className="mt-1 text-sm text-creme/75">{trio.note}</p>
            <p className="mt-4 text-lg">{trio.short}</p>
            {detailed && <p className="mt-3 text-sm text-creme/80">{trio.forYou}</p>}
            <p className="mt-4 text-sm text-or">{economie}</p>
          </div>
          <div className="rounded-2xl border border-creme/15 bg-vert-fonce/60 p-5 md:p-6">
            <ul className="space-y-3">
              {trioModules.map((m) => (
                <li key={m} className="flex items-center gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-or/20 text-or">
                    <IconCheck className="h-4 w-4" />
                  </span>
                  <span className="font-medium">{fd.items[m].name}</span>
                </li>
              ))}
            </ul>
            <p className="mt-5 border-t border-creme/15 pt-4 text-sm text-creme/75">
              <span className="block font-display text-xl font-bold text-or">
                <Mensualites id="trio" lang={lang} />
              </span>{" "}
              {fd.perMonth}
              <span className="mt-1 block text-xs">
                {dict.pricing.registration}{lang === "fr" ? " : " : ": "}<Mensualites id="trio" lang={lang} quoi="inscription" />
              </span>
            </p>
            <Link href={`/${lang}/inscription?formation=trio`} className="btn-gold mt-5 w-full">
              {dict.nav.inscription}
              <IconFleche className="h-4 w-4" />
            </Link>
            {detailed && (
              <QuestionWhatsApp nom={trio.note ? `${trio.name} (${trio.note})` : trio.name} lang={lang} dict={dict} className="mt-3 block text-center text-xs font-medium text-or underline-offset-4 hover:underline" />
            )}
          </div>
        </div>
      </article>
    </div>
  );
}
