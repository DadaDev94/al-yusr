"use server";

import { refresh } from "next/cache";
import { COHORTE_CAPACITE_MAX, creneaux } from "@/lib/catalog";
import {
  formationsCohorte,
  niveauxCohorte,
  statutsCandidature,
  statutsCohorte,
  type ActionResult,
} from "@/lib/admin";
import { requireMembre, type Membre } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase";

// Chaque action peut être appelée par une requête POST directe : le compte est revérifié ici.
async function db(): Promise<[NonNullable<ReturnType<typeof supabaseAdmin>>, Membre]> {
  const membre = await requireMembre();
  const client = supabaseAdmin();
  if (!client) throw new Error("Base de données non connectée");
  return [client, membre];
}

const text = (fd: FormData, key: string, max = 200) => String(fd.get(key) ?? "").trim().slice(0, max);
const uuid = (fd: FormData, key: string) => {
  const v = text(fd, key, 36);
  return /^[0-9a-f-]{36}$/i.test(v) ? v : null;
};
const oneOf = <T extends string>(v: string, allowed: readonly T[]): T | null =>
  (allowed as readonly string[]).includes(v) ? (v as T) : null;
const dateOrNull = (v: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);

function done(error: { message: string } | null, okMessage: string): ActionResult {
  if (error) {
    console.error("[back-office]", error);
    return { ok: false, message: error.message.includes("Cohorte complète") ? "Cohorte complète : capacité atteinte." : "Enregistrement impossible. Réessayez." };
  }
  refresh();
  return { ok: true, message: okMessage };
}

/** Statut et notes internes d'un candidat. */
export async function updateCandidature(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const [client, membre] = await db();
  const id = uuid(fd, "id");
  const statut = oneOf(text(fd, "statut", 20), statutsCandidature);
  if (!id || !statut) return { ok: false, message: "Données invalides." };
  const notes = text(fd, "notes_internes", 2000) || null;
  const { error } = await client
    .from("candidatures")
    .update({ statut, notes_internes: notes, maj_par: membre.nom, maj_le: new Date().toISOString() })
    .eq("id", id);
  return done(error, "Enregistré.");
}

/** Nouvelle cohorte, en constitution. */
export async function createCohorte(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const [client] = await db();
  const formation = oneOf(text(fd, "formation", 30), formationsCohorte);
  const creneau = oneOf(text(fd, "creneau", 30), creneaux);
  const nom = text(fd, "nom", 120);
  if (!formation || !creneau || !nom) return { ok: false, message: "Nom, formation et créneau sont obligatoires." };
  const capacite = Math.min(COHORTE_CAPACITE_MAX, Math.max(1, Number(text(fd, "capacite", 3)) || COHORTE_CAPACITE_MAX));
  const { error } = await client.from("cohortes").insert({
    nom,
    formation,
    niveau: oneOf(text(fd, "niveau", 20), niveauxCohorte),
    creneau,
    horaire: text(fd, "horaire", 120) || null,
    enseignant: text(fd, "enseignant", 120) || null,
    date_debut: dateOrNull(text(fd, "date_debut", 10)),
    capacite,
  });
  return done(error, `Cohorte « ${nom} » créée.`);
}

/** Statut, horaire, enseignant et date de début d'une cohorte. */
export async function updateCohorte(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const [client] = await db();
  const id = uuid(fd, "id");
  const statut = oneOf(text(fd, "statut", 20), statutsCohorte);
  if (!id || !statut) return { ok: false, message: "Données invalides." };
  const { error } = await client
    .from("cohortes")
    .update({
      statut,
      horaire: text(fd, "horaire", 120) || null,
      enseignant: text(fd, "enseignant", 120) || null,
      date_debut: dateOrNull(text(fd, "date_debut", 10)),
    })
    .eq("id", id);
  return done(error, "Cohorte mise à jour.");
}

/** Place un candidat dans une cohorte (plafond de capacité garanti par la base). */
export async function addMembre(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const [client] = await db();
  const cohorte_id = uuid(fd, "cohorte_id");
  const candidature_id = uuid(fd, "candidature_id");
  if (!cohorte_id || !candidature_id) return { ok: false, message: "Choisissez un candidat." };
  const { error } = await client.from("cohorte_membres").insert({ cohorte_id, candidature_id });
  if (error?.code === "23505") return { ok: false, message: "Ce candidat est déjà dans la cohorte." };
  return done(error, "Élève ajouté.");
}

/** Retire un candidat d'une cohorte. */
export async function removeMembre(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const [client] = await db();
  const cohorte_id = uuid(fd, "cohorte_id");
  const candidature_id = uuid(fd, "candidature_id");
  if (!cohorte_id || !candidature_id) return { ok: false, message: "Données invalides." };
  const { error } = await client
    .from("cohorte_membres")
    .delete()
    .eq("cohorte_id", cohorte_id)
    .eq("candidature_id", candidature_id);
  return done(error, "Élève retiré.");
}
