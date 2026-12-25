import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { hasLocale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries";
import { niveauCohorteLabel, statutCohorteLabel, type StatutCohorte } from "@/lib/admin";
import { RESSOURCES_BUCKET } from "@/lib/espace";
import { supabaseAdmin } from "@/lib/supabase";
import { ArrowLeft, BookOpen, CircleAlert, CalendarCheck, Check, ExternalLink, FileText, KeyRound, ListChecks, Plus, Save, Trash2, Undo2, Users, Video } from "lucide-react";
import { BadgeCohorte, EtatVide, EnTetePage, SquelettePage, TitreSection } from "@/components/admin/ui";
import { ActionForm } from "../ActionForm";
import { exigerMembre } from "../AdminBar";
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
    <Suspense fallback={<SquelettePage cartes={false} />}>
      <Suivi lang={lang} searchParams={searchParams} dict={dict} />
    </Suspense>
  );
}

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
  await exigerMembre(lang, "cohortes");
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
  if (erreur) return <EtatVide icone={CircleAlert} titre="Données indisponibles" texte={`Erreur : ${erreur.message}`} />;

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
      <EnTetePage
        avant={
          <Link href={`/${lang}/admin/cohortes`} className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-vert-texte/70 hover:text-vert">
            <ArrowLeft className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
            Cohortes
          </Link>
        }
        titre={c.nom}
        description={
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <BadgeCohorte statut={c.statut as StatutCohorte} />
            <span>
              {nomFormation}
              {c.niveau && <> · {niveauCohorteLabel[c.niveau as keyof typeof niveauCohorteLabel] ?? c.niveau}</>}
              {c.horaire && <> · {c.horaire}</>}
              {c.enseignant && <> · {c.enseignant}</>} · {membres.length} élève{membres.length > 1 ? "s" : ""}
            </span>
          </span>
        }
      />
      <p className="sr-only">Statut : {statutCohorteLabel[c.statut as StatutCohorte]}</p>

      <div className="space-y-8">
        {/* Lien Meet */}
        <section className="bo-carte p-5">
          <TitreSection
            icone={Video}
            titre="Lien du cours (Meet)"
            description="Le même lien sert à chaque séance. Il s'affiche dans l'espace de chaque élève de la cohorte."
          />
          <ActionForm action={majMeet} submit="Enregistrer" icone={<Save className="h-4 w-4" aria-hidden />} className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input type="hidden" name="cohorte_id" value={c.id} />
            <label className="min-w-0 flex-1">
              <span className="sr-only">Lien Meet</span>
              <input name="meet_url" type="url" defaultValue={c.meet_url ?? ""} placeholder="https://meet.google.com/abc-defg-hij" dir="ltr" className="bo-champ" />
            </label>
          </ActionForm>
          {c.meet_url && (
            <a href={c.meet_url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-vert hover:underline">
              <ExternalLink className="h-4 w-4" aria-hidden />
              Tester le lien
            </a>
          )}
        </section>

        {/* Élèves : accès et bilan */}
        <section>
          <TitreSection
            icone={Users}
            titre="Élèves et accès à leur espace"
            description="Créez le lien personnel de chaque élève puis envoyez-le sur WhatsApp. Il ouvre son espace sans mot de passe : cohorte, lien du cours, progression, présences, devoirs. Le renouveler désactive l'ancien."
          />
          {membres.length === 0 ? (
            <EtatVide icone={Users} titre="Aucun élève dans cette cohorte" texte="Ajoutez-en depuis la page Cohortes." />
          ) : (
            <ul className="space-y-3">
              {membres.map((m) => {
                const e = m.candidatures;
                const taux = assiduite(e.id);
                return (
                  <li key={e.id} className="bo-carte p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-vert">
                          {e.prenom} {e.nom}
                        </p>
                        <p dir="ltr" className="text-start text-sm text-vert-texte/60">
                          {e.whatsapp}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5 text-xs">
                        <span className={`bo-badge ${taux === null ? "bg-[#eef0ee] text-[#44524c]" : taux >= 75 ? "bg-vert-clair text-vert" : "bg-or-clair text-or-texte"}`}>
                          {taux === null ? "Aucune présence saisie" : `Assiduité : ${taux} %`}
                        </span>
                        <span className={`bo-badge ${!e.acces_hash ? "bg-[#eef0ee] text-[#44524c]" : e.acces_vu_le ? "bg-vert-clair text-vert" : "bg-or-clair text-or-texte"}`}>
                          {!e.acces_hash
                            ? "Pas de lien d'accès"
                            : e.acces_vu_le
                              ? `Espace ouvert le ${jour(e.acces_vu_le)}`
                              : `Lien créé le ${jour(e.acces_cree_le!)}, pas encore ouvert`}
                        </span>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap items-start gap-2">
                      <ActionForm
                        action={creerLienAcces}
                        submit={e.acces_hash ? "Renouveler le lien" : "Créer le lien d'accès"}
                        icone={<KeyRound className="h-3.5 w-3.5" aria-hidden />}
                        confirm={e.acces_hash ? `Créer un nouveau lien pour ${e.prenom} ? L'ancien ne fonctionnera plus.` : undefined}
                        buttonClassName={e.acces_hash ? "bo-btn-petit" : "bo-btn h-8 px-3 text-xs"}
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
                          buttonClassName="bo-btn-danger"
                        >
                          <input type="hidden" name="cohorte_id" value={c.id} />
                          <input type="hidden" name="candidature_id" value={e.id} />
                        </ActionForm>
                      )}
                    </div>
                    <ActionForm
                      action={majBilan}
                      submit="Enregistrer l'appréciation"
                      icone={<Save className="h-3.5 w-3.5" aria-hidden />}
                      buttonClassName="bo-btn-petit"
                      className="mt-4 space-y-2"
                    >
                      <input type="hidden" name="cohorte_id" value={c.id} />
                      <input type="hidden" name="candidature_id" value={e.id} />
                      <label className="block">
                        <span className="bo-label">Appréciation générale (visible par l&apos;élève)</span>
                        <textarea name="appreciation" rows={2} maxLength={2000} defaultValue={m.appreciation ?? ""} className="bo-champ" />
                      </label>
                    </ActionForm>
                    {m.appreciation_le && (
                      <p className="mt-1.5 text-xs text-vert-texte/50">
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
        <section className="bo-carte p-5">
          <TitreSection
            icone={ListChecks}
            titre="Progression du programme"
            description="Les étapes du programme de la cohorte, dans l'ordre. Cochez-les au fur et à mesure."
            droite={
              etapes.length > 0 && (
                <span className="bo-badge bg-vert-clair text-vert">
                  {atteintes} / {etapes.length} étapes atteintes
                </span>
              )
            }
          />
          {etapes.length > 0 && (
            <ol className="mb-4 divide-y divide-bord rounded-lg border border-bord">
              {etapes.map((e, i) => (
                <li key={e.id} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      e.atteinte_le ? "bg-vert text-creme" : "bg-creme-fonce text-vert"
                    }`}
                  >
                    {e.atteinte_le ? <Check className="h-3.5 w-3.5" aria-label="Atteinte" /> : i + 1}
                  </span>
                  <span className="min-w-0 flex-1 text-sm">
                    {e.titre}
                    {e.atteinte_le && <span className="ms-2 text-xs text-vert-texte/50">atteinte le {jour(e.atteinte_le)}</span>}
                  </span>
                  <ActionForm
                    action={basculerEtape}
                    submit={e.atteinte_le ? "Remettre à venir" : "Marquer atteinte"}
                    icone={e.atteinte_le ? <Undo2 className="h-3.5 w-3.5" aria-hidden /> : <Check className="h-3.5 w-3.5" aria-hidden />}
                    buttonClassName="bo-btn-petit"
                  >
                    <input type="hidden" name="id" value={e.id} />
                    <input type="hidden" name="atteinte" value={e.atteinte_le ? "0" : "1"} />
                  </ActionForm>
                  <ActionForm
                    action={supprimerEtape}
                    submit="Supprimer"
                    iconeSeule
                    icone={<Trash2 className="h-4 w-4" aria-hidden />}
                    confirm={`Supprimer l'étape « ${e.titre} » ?`}
                    buttonClassName="bo-btn-danger w-8 px-0"
                  >
                    <input type="hidden" name="id" value={e.id} />
                  </ActionForm>
                </li>
              ))}
            </ol>
          )}
          <ActionForm
            action={ajouterEtape}
            submit="Ajouter l'étape"
            icone={<Plus className="h-4 w-4" aria-hidden />}
            reinitialiser
            buttonClassName="bo-btn-secondaire"
            className="flex flex-col gap-2 sm:flex-row sm:items-center"
          >
            <input type="hidden" name="cohorte_id" value={c.id} />
            <label className="min-w-0 flex-1">
              <span className="sr-only">Nouvelle étape</span>
              <input name="titre" required maxLength={200} placeholder="Ex. Les lettres de l'alphabet" className="bo-champ" />
            </label>
          </ActionForm>
        </section>

        {/* Séances et présences */}
        <section>
          <TitreSection icone={CalendarCheck} titre="Séances et présences" />
          <ActionForm
            action={creerSeance}
            submit="Ajouter la séance"
            icone={<Plus className="h-4 w-4" aria-hidden />}
            reinitialiser
            className="bo-carte flex flex-col gap-3 p-4 sm:flex-row sm:items-end"
          >
            <input type="hidden" name="cohorte_id" value={c.id} />
            <label className="sm:w-44">
              <span className="bo-label">Date</span>
              <input name="date_seance" type="date" required defaultValue={aujourdhui} className="bo-champ" />
            </label>
            <label className="min-w-0 flex-1">
              <span className="bo-label">Sujet (facultatif)</span>
              <input name="sujet" maxLength={200} placeholder="Ex. Les voyelles courtes" className="bo-champ" />
            </label>
          </ActionForm>

          <div className="mt-4 space-y-3">
            {seances.map((s, i) => {
              const parEleve = new Map(s.presences.map((p) => [p.candidature_id, p]));
              const saisies = s.presences.length;
              return (
                <details key={s.id} open={i === 0} className="group bo-carte">
                  <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 p-4 [&::-webkit-details-marker]:hidden">
                    <span className="font-semibold text-vert">{jour(s.date_seance)}</span>
                    {s.sujet && <span className="text-sm text-vert-texte/80">{s.sujet}</span>}
                    <span className={`bo-badge ms-auto ${saisies === 0 ? "bg-or-clair text-or-texte" : "bg-vert-clair text-vert"}`}>
                      {saisies === 0 ? "Présences à saisir" : `${s.presences.filter((p) => p.statut === "present").length} présent(s) sur ${saisies}`}
                    </span>
                  </summary>
                  <div className="border-t border-bord p-4">
                    {membres.length > 0 && (
                      <ActionForm
                        action={enregistrerPresences}
                        submit="Enregistrer les présences"
                        icone={<Save className="h-4 w-4" aria-hidden />}
                        className="space-y-3"
                      >
                        <input type="hidden" name="seance_id" value={s.id} />
                        {membres.map(({ candidatures: e }) => {
                          const p = parEleve.get(e.id);
                          return (
                            <div key={e.id} className="grid gap-2 border-b border-bord pb-3 md:grid-cols-[11rem_auto_1fr] md:items-center">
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
                                    className="inline-flex h-8 cursor-pointer items-center rounded-lg border border-bord px-3 text-xs font-medium transition-colors hover:bg-creme has-checked:border-vert has-checked:bg-vert has-checked:text-creme has-focus-visible:ring-2 has-focus-visible:ring-or"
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
                                className="bo-champ"
                              />
                            </div>
                          );
                        })}
                      </ActionForm>
                    )}
                    <div className="mt-3 flex justify-end">
                      <ActionForm
                        action={supprimerSeance}
                        submit="Supprimer la séance"
                        icone={<Trash2 className="h-3.5 w-3.5" aria-hidden />}
                        confirm="Supprimer cette séance et ses présences ?"
                        buttonClassName="bo-btn-danger"
                      >
                        <input type="hidden" name="id" value={s.id} />
                      </ActionForm>
                    </div>
                  </div>
                </details>
              );
            })}
          </div>
        </section>

        {/* Devoirs et ressources */}
        <section>
          <TitreSection icone={BookOpen} titre="Devoirs et ressources" />
          <ActionForm
            action={ajouterRessource}
            submit="Publier"
            icone={<Plus className="h-4 w-4" aria-hidden />}
            reinitialiser
            className="bo-carte grid gap-4 p-5 sm:grid-cols-2"
          >
            <input type="hidden" name="cohorte_id" value={c.id} />
            <label>
              <span className="bo-label">Type</span>
              <select name="type" defaultValue="ressource" className="bo-champ">
                <option value="ressource">Ressource (document, audio, lien)</option>
                <option value="devoir">Devoir</option>
              </select>
            </label>
            <label>
              <span className="bo-label">Titre *</span>
              <input name="titre" required maxLength={200} className="bo-champ" />
            </label>
            <label className="sm:col-span-2">
              <span className="bo-label">Consigne ou description</span>
              <textarea name="description" rows={2} maxLength={2000} className="bo-champ" />
            </label>
            <label>
              <span className="bo-label">Lien (Drive, YouTube…)</span>
              <input name="lien" type="url" placeholder="https://" dir="ltr" className="bo-champ" />
            </label>
            <label>
              <span className="bo-label">Ou fichier (PDF, audio, image · 4 Mo max)</span>
              <input name="fichier" type="file" accept=".pdf,audio/*,image/*" className="bo-champ" />
            </label>
            <label>
              <span className="bo-label">À rendre le (pour un devoir)</span>
              <input name="echeance" type="date" className="bo-champ" />
            </label>
          </ActionForm>

          {ressources.length > 0 && (
            <ul className="mt-4 space-y-2">
              {ressources.map((r) => (
                <li key={r.id} className="bo-carte flex flex-wrap items-start gap-3 px-4 py-3">
                  <span className={`bo-badge ${r.type === "devoir" ? "bg-or-clair text-or-texte" : "bg-vert-clair text-vert"}`}>
                    <FileText className="h-3 w-3" aria-hidden />
                    {r.type === "devoir" ? "Devoir" : "Ressource"}
                  </span>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-semibold text-vert">{r.titre}</p>
                    {r.description && <p className="mt-0.5 whitespace-pre-line text-vert-texte/80">{r.description}</p>}
                    <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                      {r.echeance && <span className="font-medium text-or-texte">À rendre le {jour(r.echeance)}</span>}
                      {r.lien && (
                        <a href={r.lien} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-vert hover:underline">
                          <ExternalLink className="h-3 w-3" aria-hidden />
                          Ouvrir le lien
                        </a>
                      )}
                      {r.fichier_path && urls.get(r.fichier_path) && (
                        <a href={urls.get(r.fichier_path)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-vert hover:underline">
                          <FileText className="h-3 w-3" aria-hidden />
                          {r.fichier_nom ?? "Fichier"}
                        </a>
                      )}
                      <span className="text-vert-texte/50">
                        Publié le {jour(r.created_at)}
                        {r.cree_par && <> par {r.cree_par}</>}
                      </span>
                    </p>
                  </div>
                  <ActionForm
                    action={supprimerRessource}
                    submit="Supprimer"
                    iconeSeule
                    icone={<Trash2 className="h-4 w-4" aria-hidden />}
                    confirm={`Supprimer « ${r.titre} » ?`}
                    buttonClassName="bo-btn-danger w-8 px-0"
                  >
                    <input type="hidden" name="id" value={r.id} />
                  </ActionForm>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
