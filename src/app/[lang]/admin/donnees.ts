import "server-only";
import { trioModules } from "@/lib/catalog";
import type { StatutCandidature, StatutCohorte } from "@/lib/admin";
import { EVALUATIONS_BUCKET, supabaseAdmin } from "@/lib/supabase";

// Lecture des données du back-office, partagée par le tableau de bord, les candidats et les cohortes.
// (Mêmes requêtes et mêmes règles qu'avant la refonte : seul l'affichage a été réparti en plusieurs pages.)

export type Candidature = {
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

export type Cohorte = {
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

/** Candidatures prises en compte dans la demande (toutes sauf les désistées). */
export const statutsActifs: StatutCandidature[] = ["nouveau", "qualifie", "evalue", "confirme", "paye"];

/** Un candidat est concerné par une cohorte s'il a choisi sa matière, ou le Trio pour l'une des trois matières. */
export const concerne = (r: Candidature, formation: string) =>
  r.formations.includes(formation) ||
  ((trioModules as readonly string[]).includes(formation) && r.formations.includes("trio"));

export type Donnees =
  | { ok: true; db: NonNullable<ReturnType<typeof supabaseAdmin>>; rows: Candidature[]; cohortes: Cohorte[] }
  | { ok: false; erreur: string };

export async function chargerDonnees(): Promise<Donnees> {
  const db = supabaseAdmin();
  if (!db) return { ok: false, erreur: "Base de données non connectée. Renseignez SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY (voir README)." };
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
  if (cand.error || coh.error) return { ok: false, erreur: `Erreur : ${(cand.error ?? coh.error)?.message}` };
  return { ok: true, db, rows: (cand.data ?? []) as Candidature[], cohortes: (coh.data ?? []) as Cohorte[] };
}

/** Liens temporaires (1 h) vers les enregistrements audio des tests. */
export async function urlsAudio(db: NonNullable<ReturnType<typeof supabaseAdmin>>, rows: Candidature[]): Promise<Map<string, string>> {
  const signed = new Map<string, string>();
  const paths = rows.flatMap((r) => r.evaluations.map((e) => e.audio_path).filter((p): p is string => !!p));
  if (paths.length) {
    const { data: urls } = await db.storage.from(EVALUATIONS_BUCKET).createSignedUrls(paths, 3600);
    urls?.forEach((u) => u.path && u.signedUrl && signed.set(u.path, u.signedUrl));
  }
  return signed;
}
