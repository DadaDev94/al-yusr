import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, Archive, CircleAlert, Layers, Plus, Save, UserMinus, UserPlus } from "lucide-react";
import { hasLocale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries";
import { COHORTE_CAPACITE_MAX, COHORTE_SEUIL_OUVERTURE, creneaux } from "@/lib/catalog";
import {
  formationsCohorte,
  niveauCohorteLabel,
  niveauxCohorte,
  statutCandidatureLabel,
  statutCohorteLabel,
  statutsCohorte,
  type StatutCandidature,
} from "@/lib/admin";
import { whatsappLink } from "@/lib/whatsapp";
import { IconWhatsApp } from "@/components/icons";
import { BadgeCohorte, BadgeStatut, EnTetePage, EtatVide, SqueletteEnTete, SqueletteListe } from "@/components/admin/ui";
import { ActionForm } from "../ActionForm";
import { exigerMembre } from "../AdminBar";
import { addMembre, createCohorte, removeMembre, updateCohorte } from "../actions";
import { chargerDonnees, concerne, statutsActifs, type Candidature, type Cohorte } from "../donnees";

export const metadata: Metadata = { title: "Cohortes · Back-office", robots: { index: false } };

export default async function CohortesPage({ params, searchParams }: PageProps<"/[lang]/admin/cohortes">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <Suspense
      fallback={
        <div role="status" aria-label="Chargement…">
          <SqueletteEnTete />
          <SqueletteListe n={2} />
        </div>
      }
    >
      <Cohortes dict={dict} lang={lang} searchParams={searchParams} />
    </Suspense>
  );
}

/** Remplissage de la cohorte, avec un repère au seuil d'ouverture. */
function Effectif({ n, capacite }: { n: number; capacite: number }) {
  const ouvrable = n >= COHORTE_SEUIL_OUVERTURE;
  const pct = Math.min(100, Math.round((100 * n) / Math.max(1, capacite)));
  const seuil = Math.min(100, (100 * COHORTE_SEUIL_OUVERTURE) / Math.max(1, capacite));
  return (
    <div className="w-full sm:w-44">
      <p className="flex items-baseline justify-between text-xs">
        <span className="text-vert-texte/60">Élèves</span>
        <span className="font-bold tabular-nums text-vert">
          {n} / {capacite}
        </span>
      </p>
      <div
        className="relative mt-1.5 h-2 rounded-full bg-creme-fonce"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={capacite}
        aria-valuenow={n}
        aria-label={`${n} élèves sur ${capacite}, ouverture à ${COHORTE_SEUIL_OUVERTURE}`}
      >
        <div className={`h-full rounded-full transition-[width] ${ouvrable ? "bg-vert" : "bg-or"}`} style={{ width: `${pct}%` }} />
        {seuil < 100 && <span aria-hidden className="absolute -top-0.5 h-3 w-0.5 rounded bg-vert-texte/40" style={{ insetInlineStart: `${seuil}%` }} />}
      </div>
      <p className="mt-1 text-[11px] text-vert-texte/50">Ouverture à {COHORTE_SEUIL_OUVERTURE} élèves</p>
    </div>
  );
}

async function Cohortes({
  dict,
  lang,
  searchParams,
}: {
  dict: Dictionary;
  lang: string;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await exigerMembre(lang, "cohortes");
  const sp = await searchParams;
  const d = await chargerDonnees();
  if (!d.ok) return <EtatVide icone={CircleAlert} titre="Données indisponibles" texte={d.erreur} />;
  const { rows, cohortes } = d;
  const byId = new Map(rows.map((r) => [r.id, r]));
  const actifs = rows.filter((r) => statutsActifs.includes(r.statut));
  const nomFormation = (f: string) => (dict.formations.items as Record<string, { name: string }>)[f]?.name ?? f;
  const cohortesEnCours = cohortes.filter((c) => c.statut !== "terminee" && c.statut !== "annulee");
  const cohortesArchivees = cohortes.filter((c) => c.statut === "terminee" || c.statut === "annulee");

  const cohorteCard = (c: Cohorte) => {
    const membres = c.cohorte_membres.map((m) => byId.get(m.candidature_id)).filter((r): r is Candidature => !!r);
    const dejaLa = new Set(membres.map((m) => m.id));
    const ordre: StatutCandidature[] = ["paye", "confirme", "evalue", "qualifie", "nouveau"];
    const eligibles = actifs
      .filter((r) => concerne(r, c.formation) && !dejaLa.has(r.id))
      .sort((a, b) => ordre.indexOf(a.statut) - ordre.indexOf(b.statut));
    const plein = membres.length >= c.capacite;
    return (
      <article key={c.id} className="bo-carte flex flex-col">
        <div className="flex flex-col gap-4 border-b border-bord p-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold text-vert">{c.nom}</h2>
              <BadgeCohorte statut={c.statut} />
            </div>
            <p className="mt-1 text-sm text-vert-texte/70">
              {nomFormation(c.formation)}
              {c.niveau && <> · {niveauCohorteLabel[c.niveau as keyof typeof niveauCohorteLabel] ?? c.niveau}</>} ·{" "}
              {dict.slots[c.creneau as keyof typeof dict.slots] ?? c.creneau}
            </p>
          </div>
          <Effectif n={membres.length} capacite={c.capacite} />
        </div>

        <div className="space-y-5 p-5">
          <Link href={`/${lang}/admin/cohorte?id=${c.id}`} className="bo-btn-secondaire w-full justify-between sm:w-auto">
            Suivi : Meet, accès élèves, présences, devoirs
            <ArrowRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
          </Link>

          <ActionForm
            action={updateCohorte}
            submit="Enregistrer"
            icone={<Save className="h-4 w-4" aria-hidden />}
            buttonClassName="bo-btn-petit"
            className="grid gap-3 sm:grid-cols-2"
          >
            <input type="hidden" name="id" value={c.id} />
            <label>
              <span className="bo-label">Statut</span>
              <select name="statut" defaultValue={c.statut} className="bo-champ">
                {statutsCohorte.map((s) => (
                  <option key={s} value={s}>
                    {statutCohorteLabel[s]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="bo-label">Horaire</span>
              <input name="horaire" defaultValue={c.horaire ?? ""} placeholder="Samedi 20h-21h30 (GMT)" className="bo-champ" />
            </label>
            <label>
              <span className="bo-label">Enseignant</span>
              <input name="enseignant" defaultValue={c.enseignant ?? ""} className="bo-champ" />
            </label>
            <label>
              <span className="bo-label">Début</span>
              <input type="date" name="date_debut" defaultValue={c.date_debut ?? ""} className="bo-champ" />
            </label>
          </ActionForm>

          <div>
            <h3 className="mb-2 text-[11px] font-semibold tracking-[0.12em] text-vert-texte/50 uppercase">Élèves</h3>
            {membres.length === 0 ? (
              <p className="rounded-lg border border-dashed border-bord px-3 py-4 text-center text-sm text-vert-texte/60">Aucun élève pour l&apos;instant.</p>
            ) : (
              <ul className="divide-y divide-bord rounded-lg border border-bord">
                {membres.map((m) => {
                  const wa = whatsappLink(`Assalamu alaykum ${m.prenom}, ici l'Institut Al-Yusr.`, m.whatsapp);
                  return (
                    <li key={m.id} className="flex flex-wrap items-center gap-2 px-3 py-2">
                      <span className="min-w-0 flex-1 text-sm font-medium">
                        {m.prenom} {m.nom}
                      </span>
                      <BadgeStatut statut={m.statut} />
                      {wa && (
                        <a
                          href={wa}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Contacter sur WhatsApp"
                          aria-label={`Contacter ${m.prenom} ${m.nom} sur WhatsApp`}
                          className="bo-btn-icone h-8 w-8 text-[#128C7E] hover:bg-[#128C7E]/10"
                        >
                          <IconWhatsApp className="h-4 w-4" />
                        </a>
                      )}
                      <ActionForm
                        action={removeMembre}
                        submit="Retirer"
                        icone={<UserMinus className="h-3.5 w-3.5" aria-hidden />}
                        confirm={`Retirer ${m.prenom} ${m.nom} de la cohorte « ${c.nom} » ?`}
                        buttonClassName="bo-btn-danger"
                      >
                        <input type="hidden" name="cohorte_id" value={c.id} />
                        <input type="hidden" name="candidature_id" value={m.id} />
                      </ActionForm>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {plein ? (
            <p className="text-sm font-medium text-vert">Cohorte complète.</p>
          ) : eligibles.length === 0 ? (
            <p className="text-sm text-vert-texte/60">Aucun autre candidat actif pour cette matière.</p>
          ) : (
            <ActionForm
              action={addMembre}
              submit="Ajouter"
              icone={<UserPlus className="h-4 w-4" aria-hidden />}
              reinitialiser
              className="flex flex-col gap-2 sm:flex-row sm:items-center"
            >
              <input type="hidden" name="cohorte_id" value={c.id} />
              <label className="min-w-0 flex-1">
                <span className="sr-only">Candidat à ajouter</span>
                <select name="candidature_id" required defaultValue="" className="bo-champ">
                  <option value="" disabled>
                    Ajouter un candidat…
                  </option>
                  {eligibles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.prenom} {r.nom} · {statutCandidatureLabel[r.statut]} ·{" "}
                      {(dict.levelsList[r.niveau_declare as keyof typeof dict.levelsList] ?? r.niveau_declare).split(":")[0]}
                      {r.creneaux.includes(c.creneau) ? " · créneau ✓" : ""}
                    </option>
                  ))}
                </select>
              </label>
            </ActionForm>
          )}
        </div>
      </article>
    );
  };

  return (
    <>
      <EnTetePage
        titre="Cohortes"
        description={
          <>
            Créez une cohorte quand un créneau atteint {COHORTE_SEUIL_OUVERTURE} élèves confirmés (capacité : {COHORTE_CAPACITE_MAX}), puis ajoutez-y les candidats
            concernés. Le suivi de chaque cohorte (Meet, présences, devoirs) se fait depuis sa carte.
          </>
        }
      />

      <details open={sp.creer === "1"} className="group bo-carte mb-8">
        <summary className="flex cursor-pointer list-none items-center gap-3 p-4 sm:p-5 [&::-webkit-details-marker]:hidden">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-vert text-creme">
            <Plus className="h-[18px] w-[18px] transition-transform group-open:rotate-45" aria-hidden />
          </span>
          <span>
            <span className="block font-semibold text-vert">Créer une cohorte</span>
            <span className="block text-xs text-vert-texte/60">Nom, formation et créneau obligatoires</span>
          </span>
        </summary>
        <ActionForm
          action={createCohorte}
          submit="Créer la cohorte"
          icone={<Plus className="h-4 w-4" aria-hidden />}
          reinitialiser
          className="grid gap-4 border-t border-bord p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4"
        >
          <label className="sm:col-span-2">
            <span className="bo-label">Nom *</span>
            <input name="nom" required placeholder="Fiqh · Week-end soir · Cohorte 1" className="bo-champ" />
          </label>
          <label>
            <span className="bo-label">Formation *</span>
            <select name="formation" required defaultValue="" className="bo-champ">
              <option value="" disabled>
                Choisir…
              </option>
              {formationsCohorte.map((f) => (
                <option key={f} value={f}>
                  {nomFormation(f)}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="bo-label">Créneau *</span>
            <select name="creneau" required defaultValue="" className="bo-champ">
              <option value="" disabled>
                Choisir…
              </option>
              {creneaux.map((c) => (
                <option key={c} value={c}>
                  {dict.slots[c]}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="bo-label">Niveau</span>
            <select name="niveau" defaultValue="" className="bo-champ">
              <option value="">Tous niveaux</option>
              {niveauxCohorte.map((n) => (
                <option key={n} value={n}>
                  {niveauCohorteLabel[n]}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="bo-label">Horaire</span>
            <input name="horaire" placeholder="Samedi 20h-21h30 (GMT)" className="bo-champ" />
          </label>
          <label>
            <span className="bo-label">Enseignant</span>
            <input name="enseignant" className="bo-champ" />
          </label>
          <label>
            <span className="bo-label">Début</span>
            <input type="date" name="date_debut" className="bo-champ" />
          </label>
          <label>
            <span className="bo-label">Capacité</span>
            <input type="number" name="capacite" min={1} max={COHORTE_CAPACITE_MAX} defaultValue={COHORTE_CAPACITE_MAX} className="bo-champ" />
          </label>
        </ActionForm>
      </details>

      {cohortesEnCours.length === 0 ? (
        <EtatVide
          icone={Layers}
          titre="Aucune cohorte en cours"
          texte="Créez-en une quand une case du tableau de bord passe au vert."
          action={
            <Link href={`/${lang}/admin`} className="bo-btn-secondaire">
              Voir la demande
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 xl:grid-cols-2">{cohortesEnCours.map(cohorteCard)}</div>
      )}

      {cohortesArchivees.length > 0 && (
        <details className="group mt-8">
          <summary className="inline-flex cursor-pointer list-none items-center gap-2 rounded-lg px-1 text-sm font-semibold text-vert hover:underline [&::-webkit-details-marker]:hidden">
            <Archive className="h-4 w-4" aria-hidden />
            Cohortes terminées ou annulées ({cohortesArchivees.length})
          </summary>
          <div className="mt-4 grid gap-5 xl:grid-cols-2">{cohortesArchivees.map(cohorteCard)}</div>
        </details>
      )}
    </>
  );
}
