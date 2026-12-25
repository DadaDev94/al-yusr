import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { hasLocale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries";
import {
  COHORTE_CAPACITE_MAX,
  COHORTE_SEUIL_OUVERTURE,
  creneaux,
  formations,
  requiresEvaluation,
  trioModules,
  type FormationId,
} from "@/lib/catalog";
import { SITE_URL } from "@/lib/site";
import {
  formationsCohorte,
  niveauCohorteLabel,
  niveauxCohorte,
  statutCandidatureLabel,
  statutCohorteLabel,
  statutsCandidature,
  statutsCohorte,
  type StatutCandidature,
  type StatutCohorte,
} from "@/lib/admin";
import { EVALUATIONS_BUCKET, supabaseAdmin } from "@/lib/supabase";
import { whatsappLink } from "@/lib/whatsapp";
import { ActionForm } from "./ActionForm";
import { AdminBar, exigerMembre } from "./AdminBar";
import { addMembre, createCohorte, removeMembre, updateCandidature, updateCohorte } from "./actions";

export const metadata: Metadata = { title: "Back-office", robots: { index: false } };

type Candidature = {
  id: string;
  created_at: string;
  prenom: string;
  nom: string;
  genre: "F" | "M";
  whatsapp: string;
  email: string | null;
  pays: string;
  ville: string | null;
  zone_tarifaire: "national" | "diaspora";
  formations: string[];
  creneaux: string[];
  niveau_declare: string;
  locale: string;
  message: string | null;
  statut: StatutCandidature;
  notes_internes: string | null;
  maj_par: string | null;
  maj_le: string | null;
  evaluations: { created_at: string; audio_path: string | null; qcm_score: number | null; qcm_total: number | null; sans_lecture: boolean }[];
  cohorte_membres: { cohorte_id: string }[];
};

type Cohorte = {
  id: string;
  nom: string;
  formation: string;
  niveau: string | null;
  creneau: string;
  horaire: string | null;
  capacite: number;
  enseignant: string | null;
  date_debut: string | null;
  statut: StatutCohorte;
  cohorte_membres: { candidature_id: string }[];
};

type Filtres = { statut?: string; formation?: string; q?: string };

export default async function AdminPage({ params, searchParams }: PageProps<"/[lang]/admin">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <Suspense fallback={<p className="mt-8">Chargement…</p>}>
        <Dashboard dict={dict} lang={lang} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const statutsActifs: StatutCandidature[] = ["nouveau", "qualifie", "evalue", "confirme", "paye"];
const field = "rounded-lg border border-vert/20 bg-white px-2 py-1.5 text-sm";
const badgeCandidat: Record<StatutCandidature, string> = {
  nouveau: "bg-black/5",
  qualifie: "bg-or/30",
  evalue: "bg-or/50",
  confirme: "bg-vert-clair text-vert",
  paye: "bg-vert text-creme",
  desiste: "bg-red-100 text-red-800",
};

function Jauge({ n }: { n: number }) {
  const cohortes = Math.ceil(n / COHORTE_CAPACITE_MAX);
  const color = n >= COHORTE_SEUIL_OUVERTURE ? "bg-vert text-creme" : n > 0 ? "bg-or/40" : "bg-black/5 opacity-50";
  return (
    <span className={`inline-flex min-w-12 flex-col items-center rounded-lg px-2 py-1 text-sm ${color}`}>
      <strong>{n}</strong>
      {n > COHORTE_CAPACITE_MAX && <span className="text-[10px]">{cohortes} cohortes</span>}
    </span>
  );
}

/** Un candidat est concerné par une cohorte s'il a choisi sa matière, ou le Trio pour l'une des trois matières. */
const concerne = (r: Candidature, formation: string) =>
  r.formations.includes(formation) ||
  ((trioModules as readonly string[]).includes(formation) && r.formations.includes("trio"));

async function Dashboard({
  dict,
  lang,
  searchParams,
}: {
  dict: Dictionary;
  lang: string;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const membre = await exigerMembre(lang, "tableau"); // session lue à chaque requête
  const sp = await searchParams;
  const filtres: Filtres = {
    statut: typeof sp.statut === "string" ? sp.statut : undefined,
    formation: typeof sp.formation === "string" ? sp.formation : undefined,
    q: typeof sp.q === "string" ? sp.q.trim().toLowerCase() : undefined,
  };

  const db = supabaseAdmin();
  if (!db) {
    return (
      <p className="mt-8 rounded-lg bg-or/20 p-4">
        Base de données non connectée. Renseignez SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY (voir README).
      </p>
    );
  }

  const [cand, coh] = await Promise.all([
    db
      .from("candidatures")
      .select(
        "id, created_at, prenom, nom, genre, whatsapp, email, pays, ville, zone_tarifaire, formations, creneaux, niveau_declare, locale, message, statut, notes_internes, maj_par, maj_le, evaluations(created_at, audio_path, qcm_score, qcm_total, sans_lecture), cohorte_membres(cohorte_id)",
      )
      .order("created_at", { ascending: false }),
    db
      .from("cohortes")
      .select("id, nom, formation, niveau, creneau, horaire, capacite, enseignant, date_debut, statut, cohorte_membres(candidature_id)")
      .order("created_at", { ascending: false }),
  ]);
  if (cand.error || coh.error) return <p className="mt-8 text-red-700">Erreur : {(cand.error ?? coh.error)?.message}</p>;

  const rows = (cand.data ?? []) as Candidature[];
  const cohortes = (coh.data ?? []) as Cohorte[];
  const byId = new Map(rows.map((r) => [r.id, r]));
  const cohorteById = new Map(cohortes.map((c) => [c.id, c]));
  const actifs = rows.filter((r) => statutsActifs.includes(r.statut));
  const confirmes = actifs.filter((r) => r.statut === "confirme" || r.statut === "paye");
  const nomFormation = (f: string) => (dict.formations.items as Record<string, { name: string }>)[f]?.name ?? f;

  // Lignes de cohorte : une par matière ; le Trio compte dans chacune de ses trois matières.
  const lignes = formationsCohorte.map((f) => ({ key: f, label: nomFormation(f), match: (r: Candidature) => concerne(r, f) }));

  const signed = new Map<string, string>();
  const paths = rows.flatMap((r) => r.evaluations.map((e) => e.audio_path).filter((p): p is string => !!p));
  if (paths.length) {
    const { data: urls } = await db.storage.from(EVALUATIONS_BUCKET).createSignedUrls(paths, 3600);
    urls?.forEach((u) => u.path && u.signedUrl && signed.set(u.path, u.signedUrl));
  }

  const kpi = [
    { label: "Candidatures", value: rows.length },
    { label: "Évaluées", value: rows.filter((r) => r.evaluations.length > 0).length },
    { label: "Confirmées / payées", value: confirmes.length },
    { label: "Cohortes ouvertes", value: cohortes.filter((c) => c.statut === "ouverte").length },
  ];

  const cohortesEnCours = cohortes.filter((c) => c.statut !== "terminee" && c.statut !== "annulee");
  const cohortesArchivees = cohortes.filter((c) => c.statut === "terminee" || c.statut === "annulee");

  const visibles = rows.filter(
    (r) =>
      (!filtres.statut || r.statut === filtres.statut) &&
      (!filtres.formation || r.formations.includes(filtres.formation)) &&
      (!filtres.q || `${r.prenom} ${r.nom} ${r.whatsapp}`.toLowerCase().includes(filtres.q)),
  );

  const cohorteCard = (c: Cohorte) => {
    const membres = c.cohorte_membres.map((m) => byId.get(m.candidature_id)).filter((r): r is Candidature => !!r);
    const dejaLa = new Set(membres.map((m) => m.id));
    const ordre: StatutCandidature[] = ["paye", "confirme", "evalue", "qualifie", "nouveau"];
    const eligibles = actifs
      .filter((r) => concerne(r, c.formation) && !dejaLa.has(r.id))
      .sort((a, b) => ordre.indexOf(a.statut) - ordre.indexOf(b.statut));
    const plein = membres.length >= c.capacite;
    return (
      <article key={c.id} className="rounded-2xl bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-vert">{c.nom}</h3>
            <Link href={`/${lang}/admin/cohorte?id=${c.id}`} className="text-sm font-semibold text-vert underline-offset-4 hover:underline">
              Suivi de la cohorte : Meet, accès élèves, présences, devoirs →
            </Link>
            <p className="text-sm opacity-80">
              {nomFormation(c.formation)}
              {c.niveau && <> · {niveauCohorteLabel[c.niveau as keyof typeof niveauCohorteLabel] ?? c.niveau}</>}
              {" "}· {dict.slots[c.creneau as keyof typeof dict.slots] ?? c.creneau}
            </p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-sm font-semibold ${
              membres.length >= COHORTE_SEUIL_OUVERTURE ? "bg-vert text-creme" : "bg-or/40"
            }`}
          >
            {membres.length} / {c.capacite} élèves
          </span>
        </div>

        <ActionForm action={updateCohorte} submit="Enregistrer" className="mt-4 flex flex-wrap items-end gap-2">
          <input type="hidden" name="id" value={c.id} />
          <label className="text-xs">
            Statut
            <select name="statut" defaultValue={c.statut} className={`${field} block`}>
              {statutsCohorte.map((s) => <option key={s} value={s}>{statutCohorteLabel[s]}</option>)}
            </select>
          </label>
          <label className="text-xs">
            Horaire
            <input name="horaire" defaultValue={c.horaire ?? ""} placeholder="Samedi 20h-21h30 (GMT)" className={`${field} block w-48`} />
          </label>
          <label className="text-xs">
            Enseignant
            <input name="enseignant" defaultValue={c.enseignant ?? ""} className={`${field} block w-40`} />
          </label>
          <label className="text-xs">
            Début
            <input type="date" name="date_debut" defaultValue={c.date_debut ?? ""} className={`${field} block`} />
          </label>
        </ActionForm>

        <h4 className="mt-5 text-sm font-semibold">Élèves</h4>
        {membres.length === 0 ? (
          <p className="text-sm opacity-60">Aucun élève pour l&apos;instant.</p>
        ) : (
          <ul className="mt-2 divide-y divide-vert/10 text-sm">
            {membres.map((m) => {
              const wa = whatsappLink(`Assalamu alaykum ${m.prenom}, ici l'Institut Al-Yusr.`, m.whatsapp);
              return (
                <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span>
                    {m.prenom} {m.nom}{" "}
                    <span className={`ms-1 rounded-full px-2 py-0.5 text-xs ${badgeCandidat[m.statut]}`}>{statutCandidatureLabel[m.statut]}</span>
                    {wa && (
                      <a href={wa} target="_blank" rel="noopener noreferrer" className="ms-2 text-xs font-medium text-[#128C7E] underline">
                        WhatsApp
                      </a>
                    )}
                  </span>
                  <ActionForm
                    action={removeMembre}
                    submit="Retirer"
                    confirm={`Retirer ${m.prenom} ${m.nom} de la cohorte « ${c.nom} » ?`}
                    buttonClassName="rounded-full border border-red-300 px-3 py-1 text-xs text-red-800 hover:bg-red-50"
                  >
                    <input type="hidden" name="cohorte_id" value={c.id} />
                    <input type="hidden" name="candidature_id" value={m.id} />
                  </ActionForm>
                </li>
              );
            })}
          </ul>
        )}

        {plein ? (
          <p className="mt-3 text-sm font-medium text-vert">Cohorte complète.</p>
        ) : eligibles.length === 0 ? (
          <p className="mt-3 text-sm opacity-60">Aucun autre candidat actif pour cette matière.</p>
        ) : (
          <ActionForm action={addMembre} submit="Ajouter" className="mt-3 flex flex-wrap items-center gap-2">
            <input type="hidden" name="cohorte_id" value={c.id} />
            <select name="candidature_id" required defaultValue="" className={`${field} max-w-full flex-1`}>
              <option value="" disabled>Ajouter un candidat…</option>
              {eligibles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.prenom} {r.nom} · {statutCandidatureLabel[r.statut]} · {(dict.levelsList[r.niveau_declare as keyof typeof dict.levelsList] ?? r.niveau_declare).split(":")[0]}
                  {r.creneaux.includes(c.creneau) ? " · créneau ✓" : ""}
                </option>
              ))}
            </select>
          </ActionForm>
        )}
      </article>
    );
  };

  return (
    <>
      <AdminBar lang={lang} membre={membre} page="tableau" />
      <h1 className="font-display text-3xl font-bold text-vert">Constitution des cohortes</h1>
      <p className="mt-2 text-sm">
        Règle d&apos;ouverture : moins de {COHORTE_SEUIL_OUVERTURE} confirmés → attente ou regroupement ·
        {" "}{COHORTE_SEUIL_OUVERTURE} à {COHORTE_CAPACITE_MAX} → ouverture · plus de {COHORTE_CAPACITE_MAX} → nouvelle cohorte.
      </p>
      <div className="mt-8 grid gap-4 sm:grid-cols-4">
        {kpi.map((k) => (
          <div key={k.label} className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="text-sm opacity-75">{k.label}</p>
            <p className="font-display text-3xl font-bold text-vert">{k.value}</p>
          </div>
        ))}
      </div>

      <h2 className="mt-10 font-display text-xl font-bold text-vert">Demande active par formation et créneau</h2>
      <p className="text-sm opacity-75">Candidatures non désistées. En vert : seuil d&apos;ouverture atteint.</p>
      <div className="mt-4 overflow-x-auto rounded-2xl bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-vert text-creme">
            <tr>
              <th className="p-3 text-start">Formation</th>
              {creneaux.map((c) => <th key={c} className="p-3">{dict.slots[c]}</th>)}
              <th className="p-3">Total</th>
              <th className="p-3">Confirmés</th>
            </tr>
          </thead>
          <tbody>
            {lignes.map((l) => {
              const inLine = actifs.filter(l.match);
              return (
                <tr key={l.key} className="border-t border-vert/10">
                  <td className="p-3 font-medium">{l.label}</td>
                  {creneaux.map((c) => (
                    <td key={c} className="p-3 text-center"><Jauge n={inLine.filter((r) => r.creneaux.includes(c)).length} /></td>
                  ))}
                  <td className="p-3 text-center font-bold">{inLine.length}</td>
                  <td className="p-3 text-center"><Jauge n={confirmes.filter(l.match).length} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h2 className="mt-12 font-display text-xl font-bold text-vert">Cohortes</h2>
      <details className="mt-4 rounded-2xl border border-or/40 bg-creme p-5">
        <summary className="cursor-pointer font-semibold text-vert">+ Créer une cohorte</summary>
        <ActionForm action={createCohorte} submit="Créer la cohorte" className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-xs sm:col-span-2">
            Nom *
            <input name="nom" required placeholder="Fiqh · Week-end soir · Cohorte 1" className={`${field} block w-full`} />
          </label>
          <label className="text-xs">
            Formation *
            <select name="formation" required defaultValue="" className={`${field} block w-full`}>
              <option value="" disabled>Choisir…</option>
              {formationsCohorte.map((f) => <option key={f} value={f}>{nomFormation(f)}</option>)}
            </select>
          </label>
          <label className="text-xs">
            Créneau *
            <select name="creneau" required defaultValue="" className={`${field} block w-full`}>
              <option value="" disabled>Choisir…</option>
              {creneaux.map((c) => <option key={c} value={c}>{dict.slots[c]}</option>)}
            </select>
          </label>
          <label className="text-xs">
            Niveau
            <select name="niveau" defaultValue="" className={`${field} block w-full`}>
              <option value="">Tous niveaux</option>
              {niveauxCohorte.map((n) => <option key={n} value={n}>{niveauCohorteLabel[n]}</option>)}
            </select>
          </label>
          <label className="text-xs">
            Horaire
            <input name="horaire" placeholder="Samedi 20h-21h30 (GMT)" className={`${field} block w-full`} />
          </label>
          <label className="text-xs">
            Enseignant
            <input name="enseignant" className={`${field} block w-full`} />
          </label>
          <label className="text-xs">
            Début
            <input type="date" name="date_debut" className={`${field} block w-full`} />
          </label>
          <label className="text-xs">
            Capacité
            <input type="number" name="capacite" min={1} max={COHORTE_CAPACITE_MAX} defaultValue={COHORTE_CAPACITE_MAX} className={`${field} block w-full`} />
          </label>
        </ActionForm>
      </details>

      {cohortesEnCours.length === 0 ? (
        <p className="mt-4 text-sm opacity-70">Aucune cohorte en cours. Créez-en une quand une ligne du tableau ci-dessus passe au vert.</p>
      ) : (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">{cohortesEnCours.map(cohorteCard)}</div>
      )}
      {cohortesArchivees.length > 0 && (
        <details className="mt-4">
          <summary className="cursor-pointer text-sm font-semibold text-vert">
            Cohortes terminées ou annulées ({cohortesArchivees.length})
          </summary>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">{cohortesArchivees.map(cohorteCard)}</div>
        </details>
      )}

      <h2 className="mt-12 font-display text-xl font-bold text-vert">Candidats</h2>
      <form method="get" className="mt-4 flex flex-wrap items-end gap-2 text-xs">
        <label>
          Recherche
          <input name="q" defaultValue={sp.q as string | undefined} placeholder="Nom ou numéro" className={`${field} block w-48`} />
        </label>
        <label>
          Statut
          <select name="statut" defaultValue={filtres.statut ?? ""} className={`${field} block`}>
            <option value="">Tous</option>
            {statutsCandidature.map((s) => <option key={s} value={s}>{statutCandidatureLabel[s]}</option>)}
          </select>
        </label>
        <label>
          Formation
          <select name="formation" defaultValue={filtres.formation ?? ""} className={`${field} block`}>
            <option value="">Toutes</option>
            {formations.map((f) => <option key={f} value={f}>{nomFormation(f)}</option>)}
          </select>
        </label>
        <button type="submit" className="rounded-full bg-or px-4 py-1.5 text-sm font-semibold text-vert">Filtrer</button>
        {(filtres.statut || filtres.formation || filtres.q) && (
          <a href={`/${lang}/admin`} className="px-2 py-1.5 text-sm underline">Effacer</a>
        )}
        <span className="ms-auto text-sm opacity-70">{visibles.length} / {rows.length} candidat(s)</span>
      </form>

      <div className="mt-4 overflow-x-auto rounded-2xl bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-vert-clair text-start">
            <tr>
              <th className="p-3 text-start">Candidat</th>
              <th className="p-3 text-start">Formations</th>
              <th className="p-3 text-start">Niveau · test</th>
              <th className="p-3 text-start">Cohortes</th>
              <th className="p-3 text-start">Suivi</th>
            </tr>
          </thead>
          <tbody>
            {visibles.map((r) => {
              // Le test peut être repassé : on montre le plus récent.
              const ev = r.evaluations.toSorted((a, b) => b.created_at.localeCompare(a.created_at))[0];
              const lienTest = r.formations.some((f) => requiresEvaluation.includes(f as FormationId))
                ? whatsappLink(messageTest(r.prenom, r.locale, r.id), r.whatsapp)
                : null;
              const wa = whatsappLink(`Assalamu alaykum ${r.prenom}, ici l'Institut Al-Yusr.`, r.whatsapp);
              const sesCohortes = r.cohorte_membres.map((m) => cohorteById.get(m.cohorte_id)).filter((c): c is Cohorte => !!c);
              return (
                <tr key={r.id} className="border-t border-vert/10 align-top">
                  <td className="p-3">
                    <p className="font-semibold">
                      {r.prenom} {r.nom} <span className="font-normal opacity-60">({r.genre})</span>
                    </p>
                    <p className="text-xs opacity-75">
                      {r.pays}{r.ville && ` · ${r.ville}`} · {r.zone_tarifaire === "national" ? "Sénégal" : "International"}
                    </p>
                    <p className="text-xs opacity-75">
                      <span dir="ltr">{r.whatsapp}</span>
                      {wa && (
                        <a href={wa} target="_blank" rel="noopener noreferrer" className="ms-2 font-medium text-[#128C7E] underline">WhatsApp</a>
                      )}
                    </p>
                    {r.email && <p className="text-xs opacity-75">{r.email}</p>}
                    <p className="text-xs opacity-50">Inscrit le {new Date(r.created_at).toLocaleDateString("fr-FR")}</p>
                    {r.message && <p className="mt-1 max-w-xs text-xs italic opacity-80">« {r.message} »</p>}
                  </td>
                  <td className="p-3">
                    {r.formations.map((f) => nomFormation(f)).join(", ")}
                    <p className="mt-1 text-xs opacity-70">{r.creneaux.map((c) => dict.slots[c as keyof typeof dict.slots] ?? c).join(" · ")}</p>
                  </td>
                  <td className="p-3">
                    <p>{(dict.levelsList[r.niveau_declare as keyof typeof dict.levelsList] ?? r.niveau_declare).split(":")[0]}</p>
                    {!ev ? (
                      <span className="text-xs opacity-60">Test à passer</span>
                    ) : (
                      <div className="mt-1 space-y-1 text-xs">
                        <div>
                          QCM {ev.qcm_score}/{ev.qcm_total}
                          {r.evaluations.length > 1 && <span className="opacity-60"> · {r.evaluations.length} essais, le dernier affiché</span>}
                        </div>
                        {ev.sans_lecture && <div className="opacity-70">Ne lit pas encore</div>}
                        {ev.audio_path && signed.get(ev.audio_path) && (
                          <audio controls preload="none" src={signed.get(ev.audio_path)} className="h-8 w-52" />
                        )}
                      </div>
                    )}
                    {lienTest && (
                      <a href={lienTest} target="_blank" rel="noopener noreferrer" className="mt-1 block text-xs font-medium text-[#128C7E] underline">
                        Envoyer le lien du test
                      </a>
                    )}
                  </td>
                  <td className="p-3 text-xs">
                    {sesCohortes.length === 0 ? <span className="opacity-60">—</span> : sesCohortes.map((c) => <p key={c.id}>{c.nom}</p>)}
                  </td>
                  <td className="p-3">
                    <ActionForm action={updateCandidature} submit="Enregistrer" className="flex min-w-64 flex-col gap-2">
                      <input type="hidden" name="id" value={r.id} />
                      <select name="statut" defaultValue={r.statut} className={`${field} ${badgeCandidat[r.statut]}`}>
                        {statutsCandidature.map((s) => <option key={s} value={s}>{statutCandidatureLabel[s]}</option>)}
                      </select>
                      <textarea
                        name="notes_internes"
                        defaultValue={r.notes_internes ?? ""}
                        rows={2}
                        maxLength={2000}
                        placeholder="Notes internes (appel, paiement, remarque…)"
                        className={field}
                      />
                    </ActionForm>
                    {r.maj_par && (
                      <p className="mt-1 text-xs text-vert-texte/60">
                        Modifié par {r.maj_par}
                        {r.maj_le && <> le {new Date(r.maj_le).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</>}
                      </p>
                    )}
                  </td>
                </tr>
              );
            })}
            {visibles.length === 0 && (
              <tr>
                <td colSpan={5} className="p-6 text-center opacity-60">Aucun candidat.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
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
