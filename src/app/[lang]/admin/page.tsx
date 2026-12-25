import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, BadgeCheck, CircleAlert, ClipboardCheck, Filter, GraduationCap, Inbox, Plus, RotateCcw, Users, type LucideIcon } from "lucide-react";
import { hasLocale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries";
import { COHORTE_CAPACITE_MAX, COHORTE_SEUIL_OUVERTURE, creneaux } from "@/lib/catalog";
import { formationsCohorte, statutCandidatureLabel, statutsCandidature } from "@/lib/admin";
import { EnTetePage, EtatVide, SquelettePage, TitreSection } from "@/components/admin/ui";
import { exigerMembre } from "./AdminBar";
import { chargerDonnees, concerne, statutsActifs, type Candidature } from "./donnees";
import { dansPeriode, groupesStatut, niveauxFiltre, statutCorrespond } from "./filtres";

export const metadata: Metadata = { title: "Back-office", robots: { index: false } };

export default async function AdminPage({ params, searchParams }: PageProps<"/[lang]/admin">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <Suspense fallback={<SquelettePage />}>
      <Dashboard dict={dict} lang={lang} searchParams={searchParams} />
    </Suspense>
  );
}

/** Pastille d'effectif : verte au seuil d'ouverture, dorée en dessous ; au-delà de la capacité, nombre de cohortes nécessaires. */
function Jauge({ n, href, titre }: { n: number; href?: string; titre?: string }) {
  const cohortes = Math.ceil(n / COHORTE_CAPACITE_MAX);
  if (n === 0) return <span className="text-sm text-vert-texte/30">0</span>;
  const couleur = n >= COHORTE_SEUIL_OUVERTURE ? "bg-vert text-creme hover:bg-vert-moyen" : "bg-or-clair text-or-texte hover:bg-or/50";
  const classe = `inline-flex h-7 min-w-9 items-center justify-center rounded-full px-2.5 text-sm font-bold tabular-nums transition-colors ${couleur}`;
  return (
    <span className="inline-flex flex-col items-center gap-0.5">
      {href ? (
        <Link href={href} className={classe} title={titre} aria-label={titre}>
          {n}
        </Link>
      ) : (
        <span className={classe}>{n}</span>
      )}
      {n > COHORTE_CAPACITE_MAX && <span className="text-[11px] font-medium text-vert">{cohortes} cohortes</span>}
    </span>
  );
}

function CarteChiffre({ icone: Icone, label, valeur, aide, accent }: { icone: LucideIcon; label: string; valeur: number; aide: string; accent: string }) {
  return (
    <div className="bo-carte p-5 transition-shadow hover:shadow-[0_6px_20px_-10px_rgb(21_63_52/0.25)]">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-vert-texte/75">{label}</p>
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${accent}`}>
          <Icone className="h-[18px] w-[18px]" aria-hidden />
        </span>
      </div>
      <p className="mt-2 font-display text-3xl font-bold tabular-nums text-vert">{valeur}</p>
      <p className="mt-1 text-xs text-vert-texte/60">{aide}</p>
    </div>
  );
}

async function Dashboard({
  dict,
  lang,
  searchParams,
}: {
  dict: Dictionary;
  lang: string;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await exigerMembre(lang, "tableau"); // session lue à chaque requête
  // Anciennes adresses filtrées (/admin?statut=…) : la liste des candidats a maintenant sa propre page.
  const sp = await searchParams;
  const filtres = new URLSearchParams();
  for (const k of ["q", "statut", "formation"]) if (typeof sp[k] === "string" && sp[k]) filtres.set(k, sp[k] as string);
  if (filtres.size) redirect(`/${lang}/admin/candidats?${filtres}`);

  const d = await chargerDonnees();
  if (!d.ok) {
    return (
      <EtatVide icone={CircleAlert} titre="Données indisponibles" texte={d.erreur} />
    );
  }
  const { rows, cohortes } = d;
  const actifs = rows.filter((r) => statutsActifs.includes(r.statut));
  const confirmes = actifs.filter((r) => r.statut === "confirme" || r.statut === "paye");
  const nomFormation = (f: string) => (dict.formations.items as Record<string, { name: string }>)[f]?.name ?? f;

  // Lignes de cohorte : une par matière ; le Trio compte dans chacune de ses trois matières.
  // Filtres du tableau de la demande (les chiffres clés restent calculés sur toutes les candidatures).
  const un = (k: string) => (typeof sp[k] === "string" && sp[k] ? (sp[k] as string) : undefined);
  const date = (v?: string) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);
  const tf = {
    etat: [...statutsCandidature, ...Object.keys(groupesStatut)].includes(un("etat") ?? "") ? un("etat") : undefined,
    niveau: (niveauxFiltre as readonly string[]).includes(un("niveau") ?? "") ? un("niveau") : undefined,
    du: date(un("du")),
    au: date(un("au")),
  };
  const tableauFiltre = !!(tf.etat || tf.niveau || tf.du || tf.au);
  const demande = rows.filter(
    (r) => statutCorrespond(r, tf.etat ?? "actifs") && (!tf.niveau || r.niveau_declare === tf.niveau) && dansPeriode(r, tf.du, tf.au),
  );
  const demandeConfirmee = demande.filter((r) => r.statut === "confirme" || r.statut === "paye");
  const niveauCourt = (n: string) =>
    n === "non_concerne" ? "Non concerné (pas de lecture)" : (dict.levelsList[n as keyof typeof dict.levelsList] ?? n).split(":")[0];
  // Lien vers la liste des candidats correspondant à une case du tableau.
  const vers = (matiere: string, extra: Record<string, string | undefined>) => {
    const p = new URLSearchParams({ matiere, statut: tf.etat ?? "actifs" });
    for (const [k, v] of Object.entries({ niveau: tf.niveau, du: tf.du, au: tf.au, ...extra })) if (v) p.set(k, v);
    return `/${lang}/admin/candidats?${p}`;
  };

  const lignes = formationsCohorte.map((f) => ({ key: f, label: nomFormation(f), match: (r: Candidature) => concerne(r, f) }));

  const kpi = [
    { label: "Candidatures", value: rows.length, icone: Users, aide: "Toutes les pré-inscriptions reçues", accent: "bg-creme text-vert" },
    { label: "Évaluées", value: rows.filter((r) => r.evaluations.length > 0).length, icone: ClipboardCheck, aide: "Test de niveau en ligne envoyé", accent: "bg-or-clair text-or-texte" },
    { label: "Confirmées / payées", value: confirmes.length, icone: BadgeCheck, aide: "Statut « Confirmé » ou « Payé »", accent: "bg-vert-clair text-vert" },
    { label: "Cohortes ouvertes", value: cohortes.filter((c) => c.statut === "ouverte").length, icone: GraduationCap, aide: "Statut « Ouverte »", accent: "bg-vert text-or" },
  ];

  return (
    <>
      <EnTetePage
        titre="Constitution des cohortes"
        description="Suivez la demande par formation et par créneau. Quand une case passe au vert, le seuil d'ouverture est atteint : vous pouvez créer la cohorte."
        actions={
          <>
            <Link href={`/${lang}/admin/candidats`} className="bo-btn-secondaire">
              <Users className="h-4 w-4" aria-hidden />
              Candidats
            </Link>
            <Link href={`/${lang}/admin/cohortes?creer=1`} className="bo-btn">
              <Plus className="h-4 w-4" aria-hidden />
              Créer une cohorte
            </Link>
          </>
        }
      />

      <section aria-label="Chiffres clés" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpi.map((k) => (
          <CarteChiffre key={k.label} icone={k.icone} label={k.label} valeur={k.value} aide={k.aide} accent={k.accent} />
        ))}
      </section>

      <section className="mt-10">
        <TitreSection
          titre="Demande active par formation et créneau"
          description="Par défaut : candidatures non désistées. Un élève du Trio compte dans Fiqh, Sīra et Sciences du Coran. Cliquez sur un nombre pour voir les candidats concernés."
        />

        {/* Filtres du tableau */}
        <form method="get" className="bo-carte mb-4 grid grid-cols-2 gap-3 p-3 sm:p-4 lg:grid-cols-[1fr_1fr_10rem_10rem_auto] lg:items-end">
          <label className="min-w-0">
            <span className="bo-label">Statut</span>
            <select name="etat" defaultValue={tf.etat ?? ""} className="bo-champ">
              <option value="">Tous sauf désistés</option>
              <option value="confirmes">{groupesStatut.confirmes}</option>
              {statutsCandidature.map((s) => (
                <option key={s} value={s}>
                  {statutCandidatureLabel[s]}
                </option>
              ))}
            </select>
          </label>
          <label className="min-w-0">
            <span className="bo-label">Niveau déclaré</span>
            <select name="niveau" defaultValue={tf.niveau ?? ""} className="bo-champ">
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
            <input type="date" name="du" defaultValue={tf.du} className="bo-champ" />
          </label>
          <label className="min-w-0">
            <span className="bo-label">au</span>
            <input type="date" name="au" defaultValue={tf.au} className="bo-champ" />
          </label>
          <div className="col-span-2 flex gap-2 lg:col-span-1">
            <button type="submit" className="bo-btn flex-1 lg:flex-none">
              <Filter className="h-4 w-4" aria-hidden />
              Appliquer
            </button>
            {tableauFiltre && (
              <Link href={`/${lang}/admin`} className="bo-btn-secondaire" title="Effacer les filtres du tableau">
                <RotateCcw className="h-4 w-4" aria-hidden />
                <span className="lg:sr-only">Réinitialiser</span>
              </Link>
            )}
          </div>
        </form>
        {tableauFiltre && (
          <p className="-mt-2 mb-4 text-xs text-vert-texte/60" role="status">
            Tableau filtré : {demande.length} candidature{demande.length > 1 ? "s" : ""} prise{demande.length > 1 ? "s" : ""} en compte. Les chiffres clés en haut de page restent
            calculés sur l&apos;ensemble.
          </p>
        )}

        {/* Règle d'ouverture, rappelée en clair */}
        <p className="mb-2 text-xs font-semibold text-vert-texte/70">Règle d&apos;ouverture, selon le nombre d&apos;élèves confirmés :</p>
        <ol className="mb-4 grid gap-2 text-xs sm:grid-cols-3">
          <li className="flex items-center gap-2.5 rounded-lg border border-bord bg-white px-3 py-2">
            <span className="inline-flex h-6 min-w-8 items-center justify-center rounded-full bg-or-clair px-2 font-bold text-or-texte">&lt; {COHORTE_SEUIL_OUVERTURE}</span>
            <span>Attente ou regroupement</span>
          </li>
          <li className="flex items-center gap-2.5 rounded-lg border border-bord bg-white px-3 py-2">
            <span className="inline-flex h-6 min-w-8 items-center justify-center rounded-full bg-vert px-2 font-bold text-creme">
              {COHORTE_SEUIL_OUVERTURE}–{COHORTE_CAPACITE_MAX}
            </span>
            <span>Ouverture de la cohorte</span>
          </li>
          <li className="flex items-center gap-2.5 rounded-lg border border-bord bg-white px-3 py-2">
            <span className="inline-flex h-6 min-w-8 items-center justify-center rounded-full bg-vert px-2 font-bold text-creme">&gt; {COHORTE_CAPACITE_MAX}</span>
            <span>Nouvelle cohorte en plus</span>
          </li>
        </ol>

        {demande.length === 0 ? (
          tableauFiltre ? (
            <EtatVide
              icone={Inbox}
              titre="Aucune candidature pour ces filtres"
              texte="Élargissez la période ou choisissez un autre statut."
              action={
                <Link href={`/${lang}/admin`} className="bo-btn-secondaire">
                  <RotateCcw className="h-4 w-4" aria-hidden />
                  Réinitialiser
                </Link>
              }
            />
          ) : (
            <EtatVide icone={Inbox} titre="Aucune candidature active" texte="Les pré-inscriptions apparaîtront ici dès qu'elles arrivent." />
          )
        ) : (
          <div className="bo-carte overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[46rem] text-sm">
                <caption className="sr-only">Nombre de candidats actifs par formation et par créneau</caption>
                <thead>
                  <tr className="border-b border-bord bg-creme/60 text-xs font-semibold tracking-wide text-vert-texte/70 uppercase">
                    <th scope="col" className="sticky start-0 bg-[#fbf8f1] px-4 py-3 text-start">Formation</th>
                    {creneaux.map((c) => (
                      <th key={c} scope="col" className="px-3 py-3 text-center font-semibold normal-case tracking-normal">
                        {dict.slots[c]}
                      </th>
                    ))}
                    <th scope="col" className="border-s border-bord px-3 py-3 text-center">Total</th>
                    <th scope="col" className="px-3 py-3 text-center">Confirmés</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-bord">
                  {lignes.map((l) => {
                    const inLine = demande.filter(l.match);
                    return (
                      <tr key={l.key} className="transition-colors hover:bg-creme/40">
                        <th scope="row" className="sticky start-0 bg-white px-4 py-3 text-start font-semibold text-vert">
                          {l.label}
                        </th>
                        {creneaux.map((c) => (
                          <td key={c} className="px-3 py-3 text-center">
                            <Jauge
                              n={inLine.filter((r) => r.creneaux.includes(c)).length}
                              href={vers(l.key, { creneau: c })}
                              titre={`Voir les candidats : ${l.label}, ${dict.slots[c]}`}
                            />
                          </td>
                        ))}
                        <td className="border-s border-bord px-3 py-3 text-center font-bold tabular-nums text-vert">
                          {inLine.length > 0 ? (
                            <Link href={vers(l.key, {})} className="rounded px-1.5 py-0.5 hover:bg-creme hover:underline" title={`Voir les candidats : ${l.label}`}>
                              {inLine.length}
                            </Link>
                          ) : (
                            inLine.length
                          )}
                        </td>
                        <td className="px-3 py-3 text-center">
                          <Jauge
                            n={demandeConfirmee.filter(l.match).length}
                            href={vers(l.key, { statut: "confirmes" })}
                            titre={`Voir les confirmés : ${l.label}`}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
        <p className="mt-3 text-xs text-vert-texte/60">
          <Link href={`/${lang}/admin/cohortes`} className="inline-flex items-center gap-1 font-semibold text-vert hover:underline">
            Gérer les cohortes
            <ArrowRight className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden />
          </Link>
        </p>
      </section>
    </>
  );
}
