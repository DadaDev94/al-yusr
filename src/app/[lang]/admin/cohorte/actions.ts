"use server";

import { randomUUID } from "node:crypto";
import { refresh } from "next/cache";
import type { ActionResult } from "@/lib/admin";
import { requireMembre, type Membre } from "@/lib/auth";
import { lienEspace, nouveauJeton, RESSOURCES_BUCKET } from "@/lib/espace";
import { dateOrNull, httpsUrl, oneOf, text, uuid } from "@/lib/form";
import { supabaseAdmin } from "@/lib/supabase";
import { whatsappLink } from "@/lib/whatsapp";

// Chaque action peut être appelée par une requête POST directe : le compte est revérifié ici.
async function db(): Promise<[NonNullable<ReturnType<typeof supabaseAdmin>>, Membre]> {
  const membre = await requireMembre();
  const client = supabaseAdmin();
  if (!client) throw new Error("Base de données non connectée");
  return [client, membre];
}

function done(error: { message: string } | null, okMessage: string): ActionResult {
  if (error) {
    console.error("[suivi]", error);
    return { ok: false, message: "Enregistrement impossible. Réessayez." };
  }
  refresh();
  return { ok: true, message: okMessage };
}

/** Vérifie que l'élève fait bien partie de la cohorte (on ne modifie que ses propres élèves). */
async function estMembre(client: NonNullable<ReturnType<typeof supabaseAdmin>>, cohorteId: string, candidatureId: string) {
  const { data } = await client
    .from("cohorte_membres")
    .select("cohorte_id")
    .eq("cohorte_id", cohorteId)
    .eq("candidature_id", candidatureId)
    .maybeSingle();
  return !!data;
}

// --- Cohorte ----------------------------------------------------------------------

/** Lien Meet fixe de la cohorte (vide pour le retirer). */
export async function majMeet(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const [client] = await db();
  const id = uuid(fd, "cohorte_id");
  const brut = text(fd, "meet_url", 300);
  const meet = brut ? httpsUrl(brut) : null;
  if (!id || (brut && !meet)) return { ok: false, message: "Lien invalide : il doit commencer par https://" };
  const { error } = await client.from("cohortes").update({ meet_url: meet }).eq("id", id);
  return done(error, meet ? "Lien du cours enregistré." : "Lien du cours retiré.");
}

// --- Accès des élèves ---------------------------------------------------------------

const messageAcces: Record<string, (prenom: string, lien: string) => string> = {
  fr: (p, l) =>
    `Assalamu alaykum ${p},\n\nVoici votre lien personnel vers votre espace élève de l’Institut Al-Yusr : votre cohorte, le lien du cours, votre progression, vos présences et vos devoirs.\n\n${l}\n\nCe lien est personnel : merci de ne pas le partager.`,
  en: (p, l) =>
    `Assalamu alaykum ${p},\n\nHere is your personal link to your Al-Yusr Institute student space: your cohort, the class link, your progress, attendance and homework.\n\n${l}\n\nThis link is personal: please do not share it.`,
  ar: (p, l) =>
    `السلام عليكم ${p}،\n\nهذا رابطك الشخصي إلى فضائك في معهد اليُسْر: مجموعتك، ورابط الدرس، وتقدّمك، وحضورك، وواجباتك.\n\n${l}\n\nهذا الرابط شخصي، نرجو عدم مشاركته.`,
};

/** Crée (ou renouvelle) le lien personnel d'un élève. L'ancien lien cesse de fonctionner. */
export async function creerLienAcces(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const [client] = await db();
  const cohorteId = uuid(fd, "cohorte_id");
  const id = uuid(fd, "candidature_id");
  if (!cohorteId || !id || !(await estMembre(client, cohorteId, id))) return { ok: false, message: "Élève introuvable dans cette cohorte." };
  const { data: eleve } = await client.from("candidatures").select("prenom, whatsapp, locale").eq("id", id).maybeSingle();
  if (!eleve) return { ok: false, message: "Élève introuvable." };

  const { jeton, hash } = nouveauJeton();
  const { error } = await client
    .from("candidatures")
    .update({ acces_hash: hash, acces_cree_le: new Date().toISOString(), acces_vu_le: null })
    .eq("id", id);
  if (error) return done(error, "");
  refresh();
  const lang = ["fr", "en", "ar"].includes(eleve.locale) ? eleve.locale : "fr";
  const lien = lienEspace(jeton, lang);
  return {
    ok: true,
    message: `Lien personnel de ${eleve.prenom} : envoyez-le-lui sur WhatsApp. Il ne sera plus affiché ; l'ancien lien éventuel ne fonctionne plus.`,
    secret: lien,
    partage: whatsappLink(messageAcces[lang](eleve.prenom, lien), eleve.whatsapp) ?? undefined,
  };
}

/** Coupe l'accès d'un élève à son espace (son lien ne fonctionne plus). */
export async function revoquerAcces(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const [client] = await db();
  const cohorteId = uuid(fd, "cohorte_id");
  const id = uuid(fd, "candidature_id");
  if (!cohorteId || !id || !(await estMembre(client, cohorteId, id))) return { ok: false, message: "Élève introuvable dans cette cohorte." };
  const { error } = await client.from("candidatures").update({ acces_hash: null }).eq("id", id);
  return done(error, "Accès désactivé.");
}

/** Bilan de l'enseignant pour un élève dans cette cohorte (visible par l'élève). */
export async function majBilan(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const [client, membre] = await db();
  const cohorteId = uuid(fd, "cohorte_id");
  const id = uuid(fd, "candidature_id");
  if (!cohorteId || !id) return { ok: false, message: "Données invalides." };
  const appreciation = text(fd, "appreciation", 2000) || null;
  const { error } = await client
    .from("cohorte_membres")
    .update({ appreciation, appreciation_par: membre.nom, appreciation_le: new Date().toISOString() })
    .eq("cohorte_id", cohorteId)
    .eq("candidature_id", id);
  return done(error, "Appréciation enregistrée.");
}

// --- Progression du programme ---------------------------------------------------------

export async function ajouterEtape(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const [client] = await db();
  const cohorteId = uuid(fd, "cohorte_id");
  const titre = text(fd, "titre", 200);
  if (!cohorteId || !titre) return { ok: false, message: "Indiquez le titre de l'étape." };
  const { data: derniere } = await client
    .from("etapes")
    .select("ordre")
    .eq("cohorte_id", cohorteId)
    .order("ordre", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { error } = await client.from("etapes").insert({ cohorte_id: cohorteId, titre, ordre: (derniere?.ordre ?? 0) + 1 });
  return done(error, "Étape ajoutée.");
}

/** Marque une étape comme atteinte (à la date du jour) ou la remet à venir. */
export async function basculerEtape(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const [client] = await db();
  const id = uuid(fd, "id");
  if (!id) return { ok: false, message: "Données invalides." };
  const atteinte = fd.get("atteinte") === "1";
  const { error } = await client
    .from("etapes")
    .update({ atteinte_le: atteinte ? new Date().toISOString().slice(0, 10) : null })
    .eq("id", id);
  return done(error, atteinte ? "Étape atteinte." : "Étape remise à venir.");
}

export async function supprimerEtape(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const [client] = await db();
  const id = uuid(fd, "id");
  if (!id) return { ok: false, message: "Données invalides." };
  const { error } = await client.from("etapes").delete().eq("id", id);
  return done(error, "Étape supprimée.");
}

// --- Séances et présences -------------------------------------------------------------

export async function creerSeance(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const [client, membre] = await db();
  const cohorteId = uuid(fd, "cohorte_id");
  const date = dateOrNull(text(fd, "date_seance", 10));
  if (!cohorteId || !date) return { ok: false, message: "Indiquez la date de la séance." };
  const { error } = await client
    .from("seances")
    .insert({ cohorte_id: cohorteId, date_seance: date, sujet: text(fd, "sujet", 200) || null, cree_par: membre.nom });
  return done(error, "Séance ajoutée : saisissez les présences ci-dessous.");
}

const statutsPresence = ["present", "absent", "excuse"] as const;

/** Présences et commentaires d'une séance, pour tous les élèves de la cohorte. */
export async function enregistrerPresences(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const [client] = await db();
  const seanceId = uuid(fd, "seance_id");
  if (!seanceId) return { ok: false, message: "Données invalides." };
  const { data: seance } = await client.from("seances").select("cohorte_id").eq("id", seanceId).maybeSingle();
  if (!seance) return { ok: false, message: "Séance introuvable." };
  const { data: membres } = await client.from("cohorte_membres").select("candidature_id").eq("cohorte_id", seance.cohorte_id);
  const autorises = new Set((membres ?? []).map((m) => m.candidature_id as string));

  const lignes = fd
    .getAll("eleve")
    .map(String)
    .filter((id) => autorises.has(id))
    .flatMap((id) => {
      const statut = oneOf(text(fd, `statut_${id}`, 10), statutsPresence);
      return statut ? [{ seance_id: seanceId, candidature_id: id, statut, appreciation: text(fd, `appreciation_${id}`, 1000) || null }] : [];
    });
  if (!lignes.length) return { ok: false, message: "Aucune présence à enregistrer." };
  const { error } = await client.from("presences").upsert(lignes, { onConflict: "seance_id,candidature_id" });
  return done(error, "Présences enregistrées.");
}

export async function supprimerSeance(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const [client] = await db();
  const id = uuid(fd, "id");
  if (!id) return { ok: false, message: "Données invalides." };
  const { error } = await client.from("seances").delete().eq("id", id);
  return done(error, "Séance supprimée.");
}

// --- Devoirs et ressources ---------------------------------------------------------------

const TAILLE_MAX = 4 * 1024 * 1024; // Vercel plafonne les requêtes à 4,5 Mo
const TYPES_FICHIER: Record<string, string> = {
  "application/pdf": "pdf",
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/ogg": "ogg",
  "audio/webm": "webm",
  "audio/wav": "wav",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function ajouterRessource(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const [client, membre] = await db();
  const cohorteId = uuid(fd, "cohorte_id");
  const type = oneOf(text(fd, "type", 10), ["devoir", "ressource"] as const);
  const titre = text(fd, "titre", 200);
  if (!cohorteId || !type || !titre) return { ok: false, message: "Type et titre obligatoires." };
  const lienBrut = text(fd, "lien", 500);
  const lien = lienBrut ? httpsUrl(lienBrut) : null;
  if (lienBrut && !lien) return { ok: false, message: "Lien invalide : il doit commencer par https://" };

  const fichier = fd.get("fichier");
  let fichier_path: string | null = null;
  let fichier_nom: string | null = null;
  if (fichier instanceof File && fichier.size > 0) {
    const ext = TYPES_FICHIER[fichier.type];
    if (!ext) return { ok: false, message: "Format accepté : PDF, audio (MP3, M4A, OGG, WAV) ou image." };
    if (fichier.size > TAILLE_MAX) return { ok: false, message: "Fichier trop lourd (4 Mo maximum). Pour un fichier plus gros, partagez un lien Drive." };
    fichier_path = `${cohorteId}/${randomUUID()}.${ext}`;
    fichier_nom = fichier.name.slice(0, 150);
    const { error } = await client.storage.from(RESSOURCES_BUCKET).upload(fichier_path, fichier, { contentType: fichier.type, upsert: false });
    if (error) {
      console.error("[suivi] envoi du fichier", error);
      return { ok: false, message: "Envoi du fichier impossible. Réessayez." };
    }
  }
  if (type === "ressource" && !lien && !fichier_path) return { ok: false, message: "Ajoutez un lien ou un fichier." };

  const { error } = await client.from("ressources").insert({
    cohorte_id: cohorteId,
    type,
    titre,
    description: text(fd, "description", 2000) || null,
    lien,
    fichier_path,
    fichier_nom,
    echeance: type === "devoir" ? dateOrNull(text(fd, "echeance", 10)) : null,
    cree_par: membre.nom,
  });
  if (error && fichier_path) await client.storage.from(RESSOURCES_BUCKET).remove([fichier_path]);
  return done(error, type === "devoir" ? "Devoir publié." : "Ressource publiée.");
}

export async function supprimerRessource(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const [client] = await db();
  const id = uuid(fd, "id");
  if (!id) return { ok: false, message: "Données invalides." };
  const { data } = await client.from("ressources").select("fichier_path").eq("id", id).maybeSingle();
  const { error } = await client.from("ressources").delete().eq("id", id);
  if (!error && data?.fichier_path) await client.storage.from(RESSOURCES_BUCKET).remove([data.fichier_path]);
  return done(error, "Supprimé.");
}
