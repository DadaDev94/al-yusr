import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { SITE_URL } from "@/lib/site";

/** Cookie de l'espace élève : contient le jeton du lien personnel (jamais lisible par le navigateur). */
export const COOKIE_ESPACE = "alyusr_espace";
export const RESSOURCES_BUCKET = "ressources";
/** Durée de la session ouverte par le lien personnel (le lien lui-même reste valable tant qu'il n'est pas remplacé). */
export const DUREE_SESSION_ESPACE = 60 * 60 * 24 * 180;

/** Jeton aléatoire (256 bits) du lien personnel, et son empreinte stockée en base. */
export function nouveauJeton(): { jeton: string; hash: string } {
  const jeton = randomBytes(32).toString("base64url");
  return { jeton, hash: empreinte(jeton) };
}

export function empreinte(jeton: string): string {
  return createHash("sha256").update(jeton).digest("hex");
}

export const jetonValide = (v: string | undefined | null): v is string => !!v && /^[A-Za-z0-9_-]{43}$/.test(v);

/** Lien personnel à envoyer à l'élève, dans la langue de son inscription. */
export function lienEspace(jeton: string, lang: string): string {
  return `${SITE_URL}/${lang}/espace/acces?t=${jeton}`;
}

export type Eleve = { id: string; prenom: string; nom: string; genre: "F" | "M"; locale: string };

/** Élève correspondant au cookie de l'espace, ou null (lien jamais ouvert, remplacé ou invalide). */
export const getEleve = cache(async (): Promise<Eleve | null> => {
  await connection();
  const jeton = (await cookies()).get(COOKIE_ESPACE)?.value;
  if (!jetonValide(jeton)) return null;
  const db = supabaseAdmin();
  if (!db) return null;
  const { data } = await db
    .from("candidatures")
    .select("id, prenom, nom, genre, locale")
    .eq("acces_hash", empreinte(jeton))
    .maybeSingle();
  return data ?? null;
});
