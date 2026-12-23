import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { hasLocale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries";
import { niveauCohorteLabel, statutCohorteLabel, type StatutCohorte } from "@/lib/admin";
import { RESSOURCES_BUCKET } from "@/lib/espace";
import { supabaseAdmin } from "@/lib/supabase";
import { ActionForm } from "../ActionForm";
import { AdminBar, exigerMembre } from "../AdminBar";
import {
  ajouterEtape,
  ajouterRessource,
  basculerEtape,
  creerLienAcces,
  creerSeance,
  enregistrerPresences,
  majBilan,
  majMeet,
  revoquerAcces,
  supprimerEtape,
  supprimerRessource,
  supprimerSeance,
} from "./actions";

export const metadata: Metadata = { title: "Suivi de cohorte · Back-office", robots: { index: false } };

type Eleve = {
  id: string;
  prenom: string;
  nom: string;
  whatsapp: string;
  acces_hash: string | null;
  acces_cree_le: string | null;
  acces_vu_le: string | null;
};
type Membre = { candidature_id: string; appreciation: string | null; appreciation_par: string | null; appreciation_le: string | null; candidatures: Eleve };
type Seance = {
  id: string;
  date_seance: string;
  sujet: string | null;
  cree_par: string | null;
  presences: { candidature_id: string; statut: "present" | "absent" | "excuse"; appreciation: string | null }[];
};
type Etape = { id: string; ordre: number; titre: string; atteinte_le: string | null };
type Ressource = {
  id: string;
  created_at: string;
  type: "devoir" | "ressource";
  titre: string;
  description: string | null;
  lien: string | null;
  fichier_path: string | null;
  fichier_nom: string | null;
  echeance: string | null;
  cree_par: string | null;
};

export default async function SuiviCohortePage({ params, searchParams }: PageProps<"/[lang]/admin/cohorte">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <Suspense fallback={<p>Chargement…</p>}>
        <Suivi lang={lang} searchParams={searchParams} dict={dict} />
      </Suspense>
    </div>
  );
}

const field = "rounded-lg border border-vert/20 bg-white px-2 py-1.5 text-sm";
const petitBouton = "rounded-full border border-vert/20 px-3 py-1 text-xs font-semibold text-vert hover:bg-vert/5";
const boutonSuppr = "rounded-full px-2 py-1 text-xs text-red-700 hover:bg-red-50";
const jour = (d: string) => new Date(d.length === 10 ? `${d}T12:00:00` : d).toLocaleDateString("fr-FR");
const statutPresence = { present: "Présent", absent: "Absent", excuse: "Excusé" } as const;

async function Suivi({
  lang,
  searchParams,
  dict,
}: {
  lang: string;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  dict: Dictionary;
}) {
  const membre = await exigerMembre(lang, "tableau");
  const brut = (await searchParams).id;
  const id = typeof brut === "string" ? brut : "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = supabaseAdmin()!;

  const [coh, mem, sea, eta, res] = await Promise.all([
    db.from("cohortes").select("id, nom, formation, niveau, horaire, enseignant, date_debut, statut, meet_url").eq("id", id).maybeSingle(),
    db
      .from("cohorte_membres")
      .select("candidature_id, appreciation, appreciation_par, appreciation_le, candidatures(id, prenom, nom, whatsapp, acces_hash, acces_cree_le, acces_vu_le)")
      .eq("cohorte_id", id),
    db
      .from("seances")
      .select("id, date_seance, sujet, cree_par, presences(candidature_id, statut, appreciation)")
      .eq("cohorte_id", id)
      .order("date_seance", { ascending: false }),
    db.from("etapes").select("id, ordre, titre, atteinte_le").eq("cohorte_id", id).order("ordre"),
    db.from("ressources").select("*").eq("cohorte_id", id).order("created_at", { ascending: false }),
  ]);
  if (!coh.data) notFound();
  const erreur = mem.error ?? sea.error ?? eta.error ?? res.error;
  if (erreur) return <p className="text-red-700">Erreur : {erreur.message}</p>;

  const c = coh.data;
  const membres = ((mem.data ?? []) as unknown as Membre[]).sort((a, b) => a.candidatures.prenom.localeCompare(b.candidatures.prenom, "fr"));
  const seances = (sea.data ?? []) as Seance[];
  const etapes = (eta.data ?? []) as Etape[];
  const ressources = (res.data ?? []) as Ressource[];
  const nomFormation = (dict.formations.items as Record<string, { name: string }>)[c.formation]?.name ?? c.formation;
  const atteintes = etapes.filter((e) => e.atteinte_le).length;
  const aujourdhui = new Date().toISOString().slice(0, 10);

  const fichiers = ressources.map((r) => r.fichier_path).filter((p): p is string => !!p);
  const urls = new Map<string, string>();
  if (fichiers.length) {
    const { data } = await db.storage.from(RESSOURCES_BUCKET).createSignedUrls(fichiers, 3600);
    data?.forEach((u) => u.path && u.signedUrl && urls.set(u.path, u.signedUrl));
  }

  // Assiduité par élève : présences / séances saisies pour lui
  const assiduite = (eleveId: string) => {
    const saisies = seances.flatMap((s) => s.presences.filter((p) => p.candidature_id === eleveId));
    if (!saisies.length) return null;
    return Math.round((100 * saisies.filter((p) => p.statut === "present").length) / saisies.length);
  };

  return (
    <>
      <AdminBar lang={lang} membre={membre} page="tableau" />
      <Link href={`/${lang}/admin`} className="text-sm text-vert hover:underline">
        ← Tableau de bord
      </Link>
      <h1 className="mt-2 font-display text-3xl font-bold text-vert">{c.nom}</h1>
      <p className="mt-1 text-sm text-vert-texte/80">
        {nomFormation}
        {c.niveau && <> · {niveauCohorteLabel[c.niveau as keyof typeof niveauCohorteLabel] ?? c.niveau}</>}
        {c.horaire && <> · {c.horaire}</>}
        {c.enseignant && <> · {c.enseignant}</>} · {statutCohorteLabel[c.statut as StatutCohorte]} · {membres.length} élève(s)
      </p>

      {/* Lien Meet */}
      <section className="carte mt-6 p-5">
        <h2 className="font-display text-lg font-bold text-vert">Lien du cours (Meet)</h2>
        <p className="mt-1 text-xs text-vert-texte/70">Le même lien sert à chaque séance. Il s&apos;affiche dans l&apos;espace de chaque élève de la cohorte.</p>
        <ActionForm action={majMeet} submit="Enregistrer" className="mt-3 flex flex-wrap items-end gap-2">
          <input type="hidden" name="cohorte_id" value={c.id} />
          <input
            name="meet_url"
            type="url"
            defaultValue={c.meet_url ?? ""}
            placeholder="https://meet.google.com/abc-defg-hij"
            dir="ltr"
            className={`${field} min-w-0 flex-1 basis-72`}
          />
        </ActionForm>
        {c.meet_url && (
          <a href={c.meet_url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm text-vert underline">
            Tester le lien
          </a>
        )}
      </section>

      {/* Élèves : accès et bilan */}
      <section className="mt-8">
        <h2 className="font-display text-xl font-bold text-vert">Élèves et accès à leur espace</h2>
        <p className="mt-1 text-sm text-vert-texte/80">
          Créez le lien personnel de chaque élève puis envoyez-le sur WhatsApp. Il ouvre son espace sans mot de passe : cohorte,
          lien du cours, progression, présences, devoirs. Le renouveler désactive l&apos;ancien.
        </p>
        {membres.length === 0 ? (
          <p className="mt-4 text-sm opacity-70">Aucun élève dans cette cohorte. Ajoutez-en depuis le tableau de bord.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {membres.map((m) => {
              const e = m.candidatures;
              const taux = assiduite(e.id);
              return (
                <li key={e.id} className="carte p-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p>
                      <span className="font-semibold text-vert">
                        {e.prenom} {e.nom}
                      </span>
                      <span dir="ltr" className="ms-2 text-sm text-vert-texte/70">
                        {e.whatsapp}
                      </span>
                    </p>
                    <p className="text-xs text-vert-texte/70">
                      {taux === null ? "Aucune présence saisie" : `Assiduité : ${taux} %`} ·{" "}
                      {!e.acces_hash
                        ? "Pas de lien d'accès"
                        : e.acces_vu_le
                          ? `Espace ouvert le ${jour(e.acces_vu_le)}`
                          : `Lien créé le ${jour(e.acces_cree_le!)}, pas encore ouvert`}
                    </p>
                  </div>
                  <div className="mt-3 flex flex-wrap items-start gap-3">
                    <ActionForm
                      action={creerLienAcces}
                      submit={e.acces_hash ? "Renouveler le lien" : "Créer le lien d'accès"}
                      confirm={e.acces_hash ? `Créer un nouveau lien pour ${e.prenom} ? L'ancien ne fonctionnera plus.` : undefined}
                      buttonClassName="rounded-full bg-vert px-4 py-1.5 text-xs font-semibold text-creme hover:bg-vert-texte"
                      className="flex flex-wrap items-center"
                    >
                      <input type="hidden" name="cohorte_id" value={c.id} />
                      <input type="hidden" name="candidature_id" value={e.id} />
                    </ActionForm>
                    {e.acces_hash && (
                      <ActionForm
                        action={revoquerAcces}
                        submit="Désactiver l'accès"
                        confirm={`Désactiver l'accès de ${e.prenom} à son espace ?`}
                        buttonClassName={petitBouton}
                      >
                        <input type="hidden" name="cohorte_id" value={c.id} />
                        <input type="hidden" name="candidature_id" value={e.id} />
                      </ActionForm>
                    )}
                  </div>
                  <ActionForm action={majBilan} submit="Enregistrer l'appréciation" className="mt-3 flex flex-wrap items-end gap-2">
                    <input type="hidden" name="cohorte_id" value={c.id} />
                    <input type="hidden" name="candidature_id" value={e.id} />
                    <label className="min-w-0 flex-1 basis-80 text-xs">
                      Appréciation générale (visible par l&apos;élève)
                      <textarea name="appreciation" rows={2} maxLength={2000} defaultValue={m.appreciation ?? ""} className={`${field} block w-full`} />
                    </label>
                  </ActionForm>
                  {m.appreciation_le && (
                    <p className="mt-1 text-xs text-vert-texte/60">
                      Par {m.appreciation_par} le {jour(m.appreciation_le)}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Progression */}
      <section className="mt-10">
        <h2 className="font-display text-xl font-bold text-vert">
          Progression du programme{" "}
          {etapes.length > 0 && (
            <span className="text-base font-normal text-vert-texte/70">
              · {atteintes} / {etapes.length} étapes atteintes
            </span>
          )}
        </h2>
        <p className="mt-1 text-sm text-vert-texte/80">Les étapes du programme de la cohorte, dans l&apos;ordre. Cochez-les au fur et à mesure.</p>
        {etapes.length > 0 && (
          <ol className="mt-4 space-y-2">
            {etapes.map((e, i) => (
              <li key={e.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-white px-4 py-2.5 shadow-sm">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    e.atteinte_le ? "bg-vert text-creme" : "bg-creme-fonce text-vert"
                  }`}
                >
                  {e.atteinte_le ? "✓" : i + 1}
                </span>
                <span className="flex-1 text-sm">
                  {e.titre}
                  {e.atteinte_le && <span className="ms-2 text-xs text-vert-texte/60">atteinte le {jour(e.atteinte_le)}</span>}
                </span>
                <ActionForm action={basculerEtape} submit={e.atteinte_le ? "Remettre à venir" : "Marquer atteinte"} buttonClassName={petitBouton}>
                  <input type="hidden" name="id" value={e.id} />
                  <input type="hidden" name="atteinte" value={e.atteinte_le ? "0" : "1"} />
                </ActionForm>
                <ActionForm action={supprimerEtape} submit="Supprimer" confirm={`Supprimer l'étape « ${e.titre} » ?`} buttonClassName={boutonSuppr}>
                  <input type="hidden" name="id" value={e.id} />
                </ActionForm>
              </li>
            ))}
          </ol>
        )}
        <ActionForm action={ajouterEtape} submit="Ajouter l'étape" className="mt-3 flex flex-wrap items-end gap-2">
          <input type="hidden" name="cohorte_id" value={c.id} />
          <input name="titre" required maxLength={200} placeholder="Ex. Les lettres de l'alphabet" className={`${field} min-w-0 flex-1 basis-72`} />
        </ActionForm>
      </section>

      {/* Séances et présences */}
      <section className="mt-10">
        <h2 className="font-display text-xl font-bold text-vert">Séances et présences</h2>
        <ActionForm action={creerSeance} submit="Ajouter la séance" className="mt-3 flex flex-wrap items-end gap-2">
          <input type="hidden" name="cohorte_id" value={c.id} />
          <label className="text-xs">
            Date
            <input name="date_seance" type="date" required defaultValue={aujourdhui} className={`${field} block`} />
          </label>
          <label className="min-w-0 flex-1 basis-64 text-xs">
            Sujet (facultatif)
            <input name="sujet" maxLength={200} placeholder="Ex. Les voyelles courtes" className={`${field} block w-full`} />
          </label>
        </ActionForm>

        <div className="mt-4 space-y-3">
          {seances.map((s, i) => {
            const parEleve = new Map(s.presences.map((p) => [p.candidature_id, p]));
            const saisies = s.presences.length;
            return (
              <details key={s.id} open={i === 0} className="carte p-5">
                <summary className="cursor-pointer">
                  <span className="font-semibold text-vert">{jour(s.date_seance)}</span>
                  {s.sujet && <span className="ms-2">· {s.sujet}</span>}
                  <span className="ms-2 text-xs text-vert-texte/60">
                    {saisies === 0
                      ? "présences à saisir"
                      : `${s.presences.filter((p) => p.statut === "present").length} présent(s) sur ${saisies}`}
                  </span>
                </summary>
                {membres.length > 0 && (
                  <ActionForm action={enregistrerPresences} submit="Enregistrer les présences" className="mt-4 space-y-3">
                    <input type="hidden" name="seance_id" value={s.id} />
                    {membres.map(({ candidatures: e }) => {
                      const p = parEleve.get(e.id);
                      return (
                        <div key={e.id} className="grid gap-2 border-b border-vert/10 pb-3 sm:grid-cols-[10rem_auto_1fr] sm:items-center">
                          <input type="hidden" name="eleve" value={e.id} />
                          <span className="text-sm font-medium">
                            {e.prenom} {e.nom}
                          </span>
                          <fieldset className="flex gap-1">
                            <legend className="sr-only">
                              Présence de {e.prenom} {e.nom}
                            </legend>
                            {(["present", "absent", "excuse"] as const).map((v) => (
                              <label
                                key={v}
                                className="cursor-pointer rounded-full border border-vert/20 px-3 py-1 text-xs has-checked:border-vert has-checked:bg-vert has-checked:text-creme"
                              >
                                <input type="radio" name={`statut_${e.id}`} value={v} defaultChecked={(p?.statut ?? "present") === v} className="sr-only" />
                                {statutPresence[v]}
                              </label>
                            ))}
                          </fieldset>
                          <input
                            name={`appreciation_${e.id}`}
                            maxLength={1000}
                            defaultValue={p?.appreciation ?? ""}
                            placeholder="Commentaire pour l'élève (facultatif)"
                            aria-label={`Commentaire pour ${e.prenom} ${e.nom}`}
                            className={`${field} w-full`}
                          />
                        </div>
                      );
                    })}
                  </ActionForm>
                )}
                <div className="mt-3 flex justify-end">
                  <ActionForm action={supprimerSeance} submit="Supprimer la séance" confirm="Supprimer cette séance et ses présences ?" buttonClassName={boutonSuppr}>
                    <input type="hidden" name="id" value={s.id} />
                  </ActionForm>
                </div>
              </details>
            );
          })}
        </div>
      </section>

      {/* Devoirs et ressources */}
      <section className="mt-10">
        <h2 className="font-display text-xl font-bold text-vert">Devoirs et ressources</h2>
        <ActionForm action={ajouterRessource} submit="Publier" className="carte mt-3 grid gap-3 p-5 sm:grid-cols-2">
          <input type="hidden" name="cohorte_id" value={c.id} />
          <label className="text-xs">
            Type
            <select name="type" defaultValue="ressource" className={`${field} block w-full`}>
              <option value="ressource">Ressource (document, audio, lien)</option>
              <option value="devoir">Devoir</option>
            </select>
          </label>
          <label className="text-xs">
            Titre *
            <input name="titre" required maxLength={200} className={`${field} block w-full`} />
          </label>
          <label className="text-xs sm:col-span-2">
            Consigne ou description
            <textarea name="description" rows={2} maxLength={2000} className={`${field} block w-full`} />
          </label>
          <label className="text-xs">
            Lien (Drive, YouTube…)
            <input name="lien" type="url" placeholder="https://" dir="ltr" className={`${field} block w-full`} />
          </label>
          <label className="text-xs">
            Ou fichier (PDF, audio, image · 4 Mo max)
            <input name="fichier" type="file" accept=".pdf,audio/*,image/*" className="mt-1 block w-full text-xs" />
          </label>
          <label className="text-xs">
            À rendre le (pour un devoir)
            <input name="echeance" type="date" className={`${field} block`} />
          </label>
        </ActionForm>

        {ressources.length > 0 && (
          <ul className="mt-4 space-y-2">
            {ressources.map((r) => (
              <li key={r.id} className="flex flex-wrap items-start gap-3 rounded-xl bg-white px-4 py-3 shadow-sm">
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${r.type === "devoir" ? "bg-or-clair text-or-texte" : "bg-vert-clair text-vert"}`}>
                  {r.type === "devoir" ? "Devoir" : "Ressource"}
                </span>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="font-semibold text-vert">{r.titre}</p>
                  {r.description && <p className="mt-0.5 whitespace-pre-line text-vert-texte/80">{r.description}</p>}
                  <p className="mt-1 flex flex-wrap gap-3 text-xs">
                    {r.echeance && <span>À rendre le {jour(r.echeance)}</span>}
                    {r.lien && (
                      <a href={r.lien} target="_blank" rel="noopener noreferrer" className="text-vert underline">
                        Ouvrir le lien
                      </a>
                    )}
                    {r.fichier_path && urls.get(r.fichier_path) && (
                      <a href={urls.get(r.fichier_path)} target="_blank" rel="noopener noreferrer" className="text-vert underline">
                        {r.fichier_nom ?? "Fichier"}
                      </a>
                    )}
                    <span className="text-vert-texte/60">
                      Publié le {jour(r.created_at)}
                      {r.cree_par && <> par {r.cree_par}</>}
                    </span>
                  </p>
                </div>
                <ActionForm action={supprimerRessource} submit="Supprimer" confirm={`Supprimer « ${r.titre} » ?`} buttonClassName={boutonSuppr}>
                  <input type="hidden" name="id" value={r.id} />
                </ActionForm>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
