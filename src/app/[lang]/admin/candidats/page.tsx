import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  FileSpreadsheet,
  RotateCcw,
  Search,
  SearchX,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";
import { hasLocale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries";
import { creneaux, formations } from "@/lib/catalog";
import { statutCandidatureLabel, statutsCandidature } from "@/lib/admin";
import { whatsappLink } from "@/lib/whatsapp";
import { IconWhatsApp } from "@/components/icons";
import { BadgeStatut, EnTetePage, EtatVide, SqueletteEnTete, SqueletteListe } from "@/components/admin/ui";
import { exigerMembre } from "../AdminBar";
import { chargerDonnees, type Candidature } from "../donnees";
import { appliquerFiltres, filtresActifs, groupesStatut, lireFiltres, niveauxFiltre, PAR_PAGE, versRequete, type Filtres } from "../filtres";
import { jour, nomPays } from "../format";

export const metadata: Metadata = { title: "Candidats · Back-office", robots: { index: false } };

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

const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`;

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
  const f = lireFiltres(await searchParams);

  const d = await chargerDonnees();
  if (!d.ok) return <EtatVide icone={CircleAlert} titre="Données indisponibles" texte={d.erreur} />;
  const { rows } = d;
  const nomFormation = (id: string) => (dict.formations.items as Record<string, { name: string }>)[id]?.name ?? id;
  const niveauCourt = (n: string) =>
    n === "non_concerne" ? "Non concerné (pas de lecture)" : (dict.levelsList[n as keyof typeof dict.levelsList] ?? n).split(":")[0];

  const visibles = appliquerFiltres(rows, f);
  const pages = Math.max(1, Math.ceil(visibles.length / PAR_PAGE));
  const page = Math.min(f.page, pages);
  const lignes = visibles.slice((page - 1) * PAR_PAGE, page * PAR_PAGE);
  const filtre = filtresActifs(f);
  const avances = !!(f.creneau || f.niveau || f.du || f.au);
  const base = `/${lang}/admin/candidats`;
  const fiche = (r: Candidature) => `/${lang}/admin/candidat?id=${r.id}&retour=${encodeURIComponent(versRequete(f, { page }))}`;

  return (
    <>
      <EnTetePage
        titre="Candidats"
        description="Toutes les pré-inscriptions. Cliquez sur un candidat pour ouvrir sa fiche : coordonnées, test, statut et notes internes."
        actions={
          <a href={`${base}/export${versRequete(f, { page: undefined })}`} className="bo-btn-secondaire" download>
            <FileSpreadsheet className="h-4 w-4 text-[#1d6f42]" aria-hidden />
            Exporter en Excel
          </a>
        }
      />

      {/* Recherche et filtres (dans l'adresse : une liste filtrée peut être partagée ou mise en favori) */}
      <form method="get" action={base} role="search" className="bo-carte mb-4 p-3 sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <label className="min-w-0 flex-1">
            <span className="bo-label">Recherche</span>
            <span className="relative block">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-vert-texte/40" aria-hidden />
              <input name="q" type="search" defaultValue={f.q} placeholder="Nom ou numéro WhatsApp" className="bo-champ ps-9" />
            </span>
          </label>
          <div className="grid grid-cols-2 gap-3 lg:flex">
            <label className="min-w-0 lg:w-48">
              <span className="bo-label">Statut</span>
              <select name="statut" defaultValue={f.statut ?? ""} className="bo-champ">
                <option value="">Tous les statuts</option>
                {Object.entries(groupesStatut).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
                {statutsCandidature.map((s) => (
                  <option key={s} value={s}>
                    {statutCandidatureLabel[s]}
                  </option>
                ))}
              </select>
            </label>
            <label className="min-w-0 lg:w-52">
              <span className="bo-label">Formation</span>
              <select name="formation" defaultValue={f.formation ?? ""} className="bo-champ">
                <option value="">Toutes les formations</option>
                {formations.map((id) => (
                  <option key={id} value={id}>
                    {nomFormation(id)}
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
              <Link href={base} className="bo-btn-secondaire" title="Effacer tous les filtres">
                <RotateCcw className="h-4 w-4" aria-hidden />
                Réinitialiser
              </Link>
            )}
          </div>
        </div>

        <details open={avances} className="group mt-3">
          <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 text-xs font-semibold text-vert hover:underline [&::-webkit-details-marker]:hidden">
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden />
            Plus de filtres : créneau, niveau, période
          </summary>
          <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <label className="min-w-0">
              <span className="bo-label">Créneau souhaité</span>
              <select name="creneau" defaultValue={f.creneau ?? ""} className="bo-champ">
                <option value="">Tous les créneaux</option>
                {creneaux.map((c) => (
                  <option key={c} value={c}>
                    {dict.slots[c]}
                  </option>
                ))}
              </select>
            </label>
            <label className="min-w-0">
              <span className="bo-label">Niveau déclaré</span>
              <select name="niveau" defaultValue={f.niveau ?? ""} className="bo-champ">
                <option value="">Tous les niveaux</option>
                {niveauxFiltre.map((n) => (
                  <option key={n} value={n}>
                    {niveauCourt(n)}
                  </option>
                ))}
              </select>
            </label>
            <label className="min-w-0">
              <span className="bo-label">Inscrits du</span>
              <input type="date" name="du" defaultValue={f.du} className="bo-champ" />
            </label>
            <label className="min-w-0">
              <span className="bo-label">au</span>
              <input type="date" name="au" defaultValue={f.au} className="bo-champ" />
            </label>
          </div>
        </details>

        {/* Garde le tri et la matière choisie depuis le tableau de bord */}
        {f.matiere && <input type="hidden" name="matiere" value={f.matiere} />}
        {f.tri !== "date" && <input type="hidden" name="tri" value={f.tri} />}
        <input type="hidden" name="ordre" value={f.ordre} />
      </form>

      {f.matiere && (
        <p className="mb-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-vert-texte/60">Venant du tableau de bord :</span>
          <span className="bo-badge bg-vert-clair py-1 text-vert">
            {nomFormation(f.matiere)} (Trio compris)
            <Link href={`${base}${versRequete(f, { matiere: undefined, page: undefined })}`} aria-label="Retirer ce filtre" title="Retirer ce filtre" className="-me-1 rounded-full p-0.5 hover:bg-vert/10">
              <X className="h-3 w-3" aria-hidden />
            </Link>
          </span>
        </p>
      )}

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm text-vert-texte/60" role="status">
        <p>
          {filtre ? (
            <>
              <strong className="font-semibold text-vert">{visibles.length}</strong> résultat{visibles.length > 1 ? "s" : ""} sur {pluriel(rows.length, "candidat")}
            </>
          ) : (
            <strong className="font-semibold text-vert">{pluriel(rows.length, "candidat")}</strong>
          )}
        </p>
        {pages > 1 && (
          <p>
            Page {page} sur {pages}
          </p>
        )}
      </div>

      {visibles.length === 0 ? (
        filtre ? (
          <EtatVide
            icone={SearchX}
            titre="Aucun candidat ne correspond"
            texte="Essayez un autre nom, un autre statut ou élargissez la période."
            action={
              <Link href={base} className="bo-btn-secondaire">
                <RotateCcw className="h-4 w-4" aria-hidden />
                Réinitialiser les filtres
              </Link>
            }
          />
        ) : (
          <EtatVide icone={Users} titre="Aucun candidat pour l'instant" texte="Les pré-inscriptions faites sur le site apparaîtront ici." />
        )
      ) : (
        <>
          {/* Tableau (tablette et ordinateur) */}
          <div className="bo-carte hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <caption className="sr-only">Liste des candidats, page {page}</caption>
                <thead>
                  <tr className="border-b border-bord bg-creme/60 text-xs text-vert-texte/70">
                    <EnTeteTri f={f} cle="nom" base={base}>
                      Candidat
                    </EnTeteTri>
                    <th scope="col" className="px-4 py-3 text-start font-semibold">WhatsApp</th>
                    <th scope="col" className="px-4 py-3 text-start font-semibold">Formations</th>
                    <EnTeteTri f={f} cle="statut" base={base}>
                      Statut
                    </EnTeteTri>
                    <th scope="col" className="px-4 py-3 text-start font-semibold">Test</th>
                    <EnTeteTri f={f} cle="date" base={base}>
                      Inscription
                    </EnTeteTri>
                    <th scope="col" className="w-10 px-2 py-3">
                      <span className="sr-only">Ouvrir</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-bord">
                  {lignes.map((r) => {
                    const wa = whatsappLink(`Assalamu alaykum ${r.prenom}, ici l'Institut Al-Yusr.`, r.whatsapp);
                    const ev = r.evaluations.toSorted((a, b) => b.created_at.localeCompare(a.created_at))[0];
                    return (
                      <tr key={r.id} className="group relative transition-colors hover:bg-creme/50">
                        <td className="px-4 py-3">
                          {/* Lien étiré : toute la ligne ouvre la fiche */}
                          <Link
                            href={fiche(r)}
                            className="font-semibold text-vert after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-or"
                          >
                            {r.prenom} {r.nom}
                          </Link>
                          <p className="text-xs text-vert-texte/55">
                            {r.genre === "F" ? "Femme" : "Homme"} · {nomPays(r.pays)}
                            {r.ville && `, ${r.ville}`}
                          </p>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5">
                            <span dir="ltr" className="text-vert-texte/80 tabular-nums">
                              {r.whatsapp}
                            </span>
                            {wa && (
                              <a
                                href={wa}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Contacter sur WhatsApp"
                                aria-label={`Contacter ${r.prenom} ${r.nom} sur WhatsApp`}
                                className="relative z-10 inline-flex h-7 w-7 items-center justify-center rounded-md text-[#128C7E] hover:bg-[#128C7E]/10"
                              >
                                <IconWhatsApp className="h-4 w-4" />
                              </a>
                            )}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex max-w-64 flex-wrap gap-1">
                            {r.formations.slice(0, 2).map((id) => (
                              <span key={id} className="bo-badge bg-vert-clair font-medium text-vert">
                                {nomFormation(id)}
                              </span>
                            ))}
                            {r.formations.length > 2 && (
                              <span className="bo-badge bg-creme font-medium text-vert-texte/70" title={r.formations.slice(2).map(nomFormation).join(", ")}>
                                +{r.formations.length - 2}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <BadgeStatut statut={r.statut} />
                        </td>
                        <td className="px-4 py-3 text-xs whitespace-nowrap">
                          {ev ? (
                            <span className="font-semibold text-vert tabular-nums">
                              QCM {ev.qcm_score}/{ev.qcm_total}
                              {ev.audio_path && <span className="ms-1 font-normal text-vert-texte/50">· audio</span>}
                            </span>
                          ) : (
                            <span className="text-vert-texte/40">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-vert-texte/70 tabular-nums">{jour(r.created_at)}</td>
                        <td className="px-2 py-3 text-vert-texte/30 group-hover:text-vert">
                          <ChevronRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Liste (mobile) */}
          <ul className="space-y-2 md:hidden">
            {lignes.map((r) => (
              <li key={r.id}>
                <Link href={fiche(r)} className="bo-carte flex items-center gap-3 p-4 active:bg-creme/50">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-vert">
                        {r.prenom} {r.nom}
                      </span>
                      <BadgeStatut statut={r.statut} />
                    </p>
                    <p className="mt-1 truncate text-xs text-vert-texte/60">{r.formations.map(nomFormation).join(" · ")}</p>
                    <p className="mt-0.5 text-xs text-vert-texte/50">Inscrit le {jour(r.created_at)}</p>
                  </div>
                  <ChevronRight className="h-5 w-5 shrink-0 text-vert-texte/30 rtl:-scale-x-100" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>

          {pages > 1 && (
            <nav aria-label="Pages" className="mt-4 flex items-center justify-between gap-3">
              {page > 1 ? (
                <Link href={`${base}${versRequete(f, { page: page - 1 })}`} className="bo-btn-secondaire" rel="prev">
                  <ChevronLeft className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
                  Précédent
                </Link>
              ) : (
                <span className="bo-btn-secondaire pointer-events-none opacity-40" aria-disabled="true">
                  <ChevronLeft className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
                  Précédent
                </span>
              )}
              <span className="text-sm text-vert-texte/60 tabular-nums">
                {(page - 1) * PAR_PAGE + 1}–{Math.min(page * PAR_PAGE, visibles.length)} sur {visibles.length}
              </span>
              {page < pages ? (
                <Link href={`${base}${versRequete(f, { page: page + 1 })}`} className="bo-btn-secondaire" rel="next">
                  Suivant
                  <ChevronRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
                </Link>
              ) : (
                <span className="bo-btn-secondaire pointer-events-none opacity-40" aria-disabled="true">
                  Suivant
                  <ChevronRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
                </span>
              )}
            </nav>
          )}
        </>
      )}
    </>
  );
}

/** En-tête de colonne triable : un clic trie, un second clic inverse l'ordre. */
function EnTeteTri({ f, cle, base, children }: { f: Filtres; cle: Filtres["tri"]; base: string; children: React.ReactNode }) {
  const actif = f.tri === cle;
  const parDefaut = cle === "nom" ? "asc" : "desc";
  const ordre = actif ? (f.ordre === "asc" ? "desc" : "asc") : parDefaut;
  const Icone = !actif ? ArrowUpDown : f.ordre === "asc" ? ArrowUp : ArrowDown;
  return (
    <th scope="col" aria-sort={actif ? (f.ordre === "asc" ? "ascending" : "descending") : undefined} className="px-4 py-3 text-start font-semibold">
      <Link href={`${base}${versRequete(f, { tri: cle, ordre, page: undefined })}`} className={`inline-flex items-center gap-1 rounded hover:text-vert ${actif ? "text-vert" : ""}`} title="Trier">
        {children}
        <Icone className={`h-3.5 w-3.5 ${actif ? "" : "opacity-40"}`} aria-hidden />
      </Link>
    </th>
  );
}
