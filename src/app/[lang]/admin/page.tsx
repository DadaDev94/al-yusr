import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, BadgeCheck, CircleAlert, ClipboardCheck, GraduationCap, Inbox, Plus, Users, type LucideIcon } from "lucide-react";
import { hasLocale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries";
import { COHORTE_CAPACITE_MAX, COHORTE_SEUIL_OUVERTURE, creneaux } from "@/lib/catalog";
import { formationsCohorte } from "@/lib/admin";
import { EnTetePage, EtatVide, SquelettePage, TitreSection } from "@/components/admin/ui";
import { exigerMembre } from "./AdminBar";
import { chargerDonnees, concerne, statutsActifs, type Candidature } from "./donnees";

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
function Jauge({ n }: { n: number }) {
  const cohortes = Math.ceil(n / COHORTE_CAPACITE_MAX);
  if (n === 0) return <span className="text-sm text-vert-texte/30">0</span>;
  const couleur = n >= COHORTE_SEUIL_OUVERTURE ? "bg-vert text-creme" : "bg-or-clair text-or-texte";
  return (
    <span className="inline-flex flex-col items-center gap-0.5">
      <span className={`inline-flex h-7 min-w-9 items-center justify-center rounded-full px-2.5 text-sm font-bold tabular-nums ${couleur}`}>{n}</span>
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
          description="Candidatures non désistées. Un élève du Trio compte dans Fiqh, Sīra et Sciences du Coran."
        />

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

        {actifs.length === 0 ? (
          <EtatVide icone={Inbox} titre="Aucune candidature active" texte="Les pré-inscriptions apparaîtront ici dès qu'elles arrivent." />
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
                    const inLine = actifs.filter(l.match);
                    return (
                      <tr key={l.key} className="transition-colors hover:bg-creme/40">
                        <th scope="row" className="sticky start-0 bg-white px-4 py-3 text-start font-semibold text-vert">
                          {l.label}
                        </th>
                        {creneaux.map((c) => (
                          <td key={c} className="px-3 py-3 text-center">
                            <Jauge n={inLine.filter((r) => r.creneaux.includes(c)).length} />
                          </td>
                        ))}
                        <td className="border-s border-bord px-3 py-3 text-center font-bold tabular-nums text-vert">{inLine.length}</td>
                        <td className="px-3 py-3 text-center">
                          <Jauge n={confirmes.filter(l.match).length} />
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
