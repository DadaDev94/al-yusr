import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Calendar, CircleAlert, Clock, GraduationCap, Layers, Mail, MapPin, Phone, RotateCcw, Save, Search, SearchX, Users } from "lucide-react";
import { hasLocale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries";
import { formations, requiresEvaluation, type FormationId } from "@/lib/catalog";
import { statutCandidatureLabel, statutsCandidature } from "@/lib/admin";
import { SITE_URL } from "@/lib/site";
import { whatsappLink } from "@/lib/whatsapp";
import { IconWhatsApp } from "@/components/icons";
import { MenuActions, type ActionMenu } from "@/components/admin/MenuActions";
import { BadgeStatut, EnTetePage, EtatVide, SqueletteEnTete, SqueletteListe } from "@/components/admin/ui";
import { ActionForm } from "../ActionForm";
import { exigerMembre } from "../AdminBar";
import { updateCandidature } from "../actions";
import { chargerDonnees, urlsAudio, type Candidature, type Cohorte } from "../donnees";

export const metadata: Metadata = { title: "Candidats · Back-office", robots: { index: false } };

type Filtres = { statut?: string; formation?: string; q?: string };

export default async function CandidatsPage({ params, searchParams }: PageProps<"/[lang]/admin/candidats">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <Suspense
      fallback={
        <div role="status" aria-label="Chargement…">
          <SqueletteEnTete />
          <div className="bo-skel mb-6 h-16 w-full" />
          <SqueletteListe />
        </div>
      }
    >
      <Candidats dict={dict} lang={lang} searchParams={searchParams} />
    </Suspense>
  );
}

const jour = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
const nomsPays = new Intl.DisplayNames(["fr"], { type: "region" });
const nomPays = (code: string) => {
  if (code === "OTHER") return "Autre pays";
  try {
    return nomsPays.of(code) ?? code;
  } catch {
    return code;
  }
};

/** Petit titre de groupe d'informations dans une fiche candidat. */
function Groupe({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0">
      <h3 className="mb-2.5 text-[11px] font-semibold tracking-[0.12em] text-vert-texte/50 uppercase">{titre}</h3>
      <div className="space-y-2 text-sm">{children}</div>
    </section>
  );
}

function Ligne({ icone: Icone, children }: { icone: typeof Phone; children: React.ReactNode }) {
  return (
    <p className="flex min-w-0 items-start gap-2">
      <Icone className="mt-0.5 h-4 w-4 shrink-0 text-vert-texte/40" aria-hidden />
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
}

async function Candidats({
  dict,
  lang,
  searchParams,
}: {
  dict: Dictionary;
  lang: string;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await exigerMembre(lang, "candidats");
  const sp = await searchParams;
  const filtres: Filtres = {
    statut: typeof sp.statut === "string" ? sp.statut : undefined,
    formation: typeof sp.formation === "string" ? sp.formation : undefined,
    q: typeof sp.q === "string" ? sp.q.trim().toLowerCase() : undefined,
  };

  const d = await chargerDonnees();
  if (!d.ok) return <EtatVide icone={CircleAlert} titre="Données indisponibles" texte={d.erreur} />;
  const { db, rows, cohortes } = d;
  const signed = await urlsAudio(db, rows);
  const cohorteById = new Map(cohortes.map((c) => [c.id, c]));
  const nomFormation = (f: string) => (dict.formations.items as Record<string, { name: string }>)[f]?.name ?? f;

  const visibles = rows.filter(
    (r) =>
      (!filtres.statut || r.statut === filtres.statut) &&
      (!filtres.formation || r.formations.includes(filtres.formation)) &&
      (!filtres.q || `${r.prenom} ${r.nom} ${r.whatsapp}`.toLowerCase().includes(filtres.q)),
  );
  const filtre = !!(filtres.statut || filtres.formation || filtres.q);

  return (
    <>
      <EnTetePage
        titre="Candidats"
        description="Toutes les pré-inscriptions : coordonnées, choix pédagogiques, résultat du test et suivi par l'équipe."
      />

      {/* Recherche et filtres (envoyés dans l'adresse, comme avant) */}
      <form method="get" role="search" className="bo-carte mb-6 flex flex-col gap-3 p-3 sm:p-4 lg:flex-row lg:items-end">
        <label className="min-w-0 flex-1">
          <span className="bo-label">Recherche</span>
          <span className="relative block">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-vert-texte/40" aria-hidden />
            <input name="q" type="search" defaultValue={sp.q as string | undefined} placeholder="Nom ou numéro WhatsApp" className="bo-champ ps-9" />
          </span>
        </label>
        <div className="grid grid-cols-2 gap-3 lg:flex">
          <label className="min-w-0 lg:w-44">
            <span className="bo-label">Statut</span>
            <select name="statut" defaultValue={filtres.statut ?? ""} className="bo-champ">
              <option value="">Tous les statuts</option>
              {statutsCandidature.map((s) => (
                <option key={s} value={s}>
                  {statutCandidatureLabel[s]}
                </option>
              ))}
            </select>
          </label>
          <label className="min-w-0 lg:w-52">
            <span className="bo-label">Formation</span>
            <select name="formation" defaultValue={filtres.formation ?? ""} className="bo-champ">
              <option value="">Toutes les formations</option>
              {formations.map((f) => (
                <option key={f} value={f}>
                  {nomFormation(f)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex gap-2">
          <button type="submit" className="bo-btn flex-1 lg:flex-none">
            <Search className="h-4 w-4" aria-hidden />
            Filtrer
          </button>
          {filtre && (
            <Link href={`/${lang}/admin/candidats`} className="bo-btn-secondaire" title="Effacer les filtres">
              <RotateCcw className="h-4 w-4" aria-hidden />
              <span className="sm:inline">Réinitialiser</span>
            </Link>
          )}
        </div>
      </form>

      <p className="mb-3 text-sm text-vert-texte/60" role="status">
        {filtre ? (
          <>
            <strong className="font-semibold text-vert">{visibles.length}</strong> résultat{visibles.length > 1 ? "s" : ""} sur {rows.length} candidat{rows.length > 1 ? "s" : ""}
          </>
        ) : (
          <>
            <strong className="font-semibold text-vert">{rows.length}</strong> candidat{rows.length > 1 ? "s" : ""}, du plus récent au plus ancien
          </>
        )}
      </p>

      {visibles.length === 0 ? (
        filtre ? (
          <EtatVide
            icone={SearchX}
            titre="Aucun candidat ne correspond"
            texte="Essayez un autre nom, un autre statut ou une autre formation."
            action={
              <Link href={`/${lang}/admin/candidats`} className="bo-btn-secondaire">
                <RotateCcw className="h-4 w-4" aria-hidden />
                Réinitialiser les filtres
              </Link>
            }
          />
        ) : (
          <EtatVide icone={Users} titre="Aucun candidat pour l'instant" texte="Les pré-inscriptions faites sur le site apparaîtront ici." />
        )
      ) : (
        <ul className="space-y-4">
          {visibles.map((r) => (
            <FicheCandidat key={r.id} r={r} dict={dict} cohorteById={cohorteById} signed={signed} nomFormation={nomFormation} />
          ))}
        </ul>
      )}
    </>
  );
}

function FicheCandidat({
  r,
  dict,
  cohorteById,
  signed,
  nomFormation,
}: {
  r: Candidature;
  dict: Dictionary;
  cohorteById: Map<string, Cohorte>;
  signed: Map<string, string>;
  nomFormation: (f: string) => string;
}) {
  // Le test peut être repassé : on montre le plus récent.
  const ev = r.evaluations.toSorted((a, b) => b.created_at.localeCompare(a.created_at))[0];
  const wa = whatsappLink(`Assalamu alaykum ${r.prenom}, ici l'Institut Al-Yusr.`, r.whatsapp);
  const lienTest = r.formations.some((f) => requiresEvaluation.includes(f as FormationId))
    ? whatsappLink(messageTest(r.prenom, r.locale, r.id), r.whatsapp)
    : null;
  const sesCohortes = r.cohorte_membres.map((m) => cohorteById.get(m.cohorte_id)).filter((c): c is Cohorte => !!c);
  const niveau = (dict.levelsList[r.niveau_declare as keyof typeof dict.levelsList] ?? r.niveau_declare).split(":")[0];
  const initiales = `${r.prenom[0] ?? ""}${r.nom[0] ?? ""}`.toUpperCase();

  const actions: ActionMenu[] = [
    ...(r.email ? [{ label: "Envoyer un e-mail", icone: "mail", href: `mailto:${r.email}` } as ActionMenu] : []),
    { label: "Copier le numéro", icone: "copier", copier: r.whatsapp },
    ...(lienTest ? [{ label: "Envoyer le lien du test", icone: "envoyer", href: lienTest, externe: true } as ActionMenu] : []),
  ];

  return (
    <li className="bo-carte">
      {/* Identité */}
      <div className="flex items-start gap-3 border-b border-bord p-4 sm:gap-4 sm:p-5">
        <span aria-hidden className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full bg-creme font-display text-sm font-bold text-vert sm:flex">
          {initiales}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h2 className="font-display text-base font-bold text-vert sm:text-lg">
              {r.prenom} {r.nom}
            </h2>
            <span className="text-xs text-vert-texte/60">{r.genre === "F" ? "Femme" : "Homme"}</span>
            <BadgeStatut statut={r.statut} />
          </div>
          <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-vert-texte/70">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-vert-texte/40" aria-hidden />
              {nomPays(r.pays)}
              {r.ville && ` · ${r.ville}`}
              <span className={`bo-badge ms-1 py-0 ${r.zone_tarifaire === "national" ? "bg-vert-clair text-vert" : "bg-or-clair text-or-texte"}`}>
                {r.zone_tarifaire === "national" ? "Sénégal" : "International"}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-vert-texte/40" aria-hidden />
              Inscrit le {jour(r.created_at)}
            </span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {wa && (
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              title="Contacter sur WhatsApp"
              aria-label={`Contacter ${r.prenom} ${r.nom} sur WhatsApp`}
              className="bo-btn-icone text-[#128C7E] hover:bg-[#128C7E]/10 hover:text-[#0b6b5f]"
            >
              <IconWhatsApp className="h-5 w-5" />
            </a>
          )}
          <MenuActions actions={actions} label={`Plus d'actions pour ${r.prenom} ${r.nom}`} />
        </div>
      </div>

      <div className="grid gap-6 p-4 sm:p-5 lg:grid-cols-[1fr_1.15fr_1.25fr]">
        <Groupe titre="Contact">
          <Ligne icone={Phone}>
            <span dir="ltr">{r.whatsapp}</span>
          </Ligne>
          {r.email ? (
            <Ligne icone={Mail}>
              <a href={`mailto:${r.email}`} className="hover:underline">
                {r.email}
              </a>
            </Ligne>
          ) : (
            <Ligne icone={Mail}>
              <span className="text-vert-texte/40">Pas d&apos;e-mail</span>
            </Ligne>
          )}
          {r.message && <blockquote className="rounded-lg border-s-2 border-or bg-creme/60 px-3 py-2 text-xs italic text-vert-texte/80">« {r.message} »</blockquote>}
        </Groupe>

        <Groupe titre="Parcours">
          <div className="flex flex-wrap gap-1.5">
            {r.formations.map((f) => (
              <span key={f} className="bo-badge bg-vert-clair font-medium text-vert">
                {nomFormation(f)}
              </span>
            ))}
          </div>
          <Ligne icone={Clock}>
            <span className="text-vert-texte/80">{r.creneaux.map((c) => dict.slots[c as keyof typeof dict.slots] ?? c).join(" · ")}</span>
          </Ligne>
          <Ligne icone={GraduationCap}>
            <span>
              <span className="text-vert-texte/60">Niveau déclaré : </span>
              {niveau}
            </span>
          </Ligne>
          <div className="rounded-lg border border-bord bg-creme/40 p-3">
            {!ev ? (
              <p className="text-xs text-vert-texte/60">Test à passer</p>
            ) : (
              <div className="space-y-2">
                <p className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="bo-badge bg-white font-bold text-vert ring-1 ring-bord">
                    QCM {ev.qcm_score}/{ev.qcm_total}
                  </span>
                  {ev.sans_lecture && <span className="text-vert-texte/70">Ne lit pas encore</span>}
                  {r.evaluations.length > 1 && <span className="text-vert-texte/50">{r.evaluations.length} essais, le dernier affiché</span>}
                </p>
                {ev.audio_path && signed.get(ev.audio_path) && (
                  <audio controls preload="none" src={signed.get(ev.audio_path)} className="h-9 w-full max-w-72" aria-label={`Enregistrement de ${r.prenom} ${r.nom}`} />
                )}
              </div>
            )}
          </div>
        </Groupe>

        <Groupe titre="Suivi">
          {sesCohortes.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <Layers className="h-4 w-4 text-vert-texte/40" aria-hidden />
              {sesCohortes.map((c) => (
                <span key={c.id} className="bo-badge bg-or-clair font-medium text-or-texte">
                  {c.nom}
                </span>
              ))}
            </div>
          )}
          <ActionForm action={updateCandidature} submit="Enregistrer" icone={<Save className="h-4 w-4" aria-hidden />} className="space-y-2.5">
            <input type="hidden" name="id" value={r.id} />
            <label className="block">
              <span className="bo-label">Statut du suivi</span>
              <select name="statut" defaultValue={r.statut} className="bo-champ">
                {statutsCandidature.map((s) => (
                  <option key={s} value={s}>
                    {statutCandidatureLabel[s]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="bo-label">Notes internes</span>
              <textarea
                name="notes_internes"
                defaultValue={r.notes_internes ?? ""}
                rows={2}
                maxLength={2000}
                placeholder="Appel, paiement, remarque…"
                className="bo-champ"
              />
            </label>
          </ActionForm>
          {r.maj_par && (
            <p className="text-xs text-vert-texte/50">
              Modifié par {r.maj_par}
              {r.maj_le && <> le {new Date(r.maj_le).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</>}
            </p>
          )}
        </Groupe>
      </div>
    </li>
  );
}

/** Message WhatsApp à l'élève avec le lien de son test de niveau, dans la langue choisie à la pré-inscription. */
function messageTest(prenom: string, locale: string, id: string): string {
  const lang = locale === "en" || locale === "ar" ? locale : "fr";
  const lien = `${SITE_URL}/${lang}/evaluation?c=${id}`;
  const textes = {
    fr: `Assalamu alaykum ${prenom}, ici l'Institut Al-Yusr. Voici le lien de votre test de niveau (environ 10 minutes) :`,
    en: `Assalamu alaykum ${prenom}, this is the Al-Yusr Institute. Here is the link to your placement test (about 10 minutes):`,
    ar: `السلام عليكم ${prenom}، معكم معهد اليسر. هذا رابط اختبار المستوى (نحو عشر دقائق):`,
  };
  return `${textes[lang]}\n\n${lien}`;
}
