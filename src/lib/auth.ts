import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { supabaseAdmin } from "@/lib/supabase";

export type Role = "admin" | "membre";
export type Membre = {
  id: string;
  email: string;
  nom: string;
  role: Role;
  doit_changer_mdp: boolean;
};

/** Clé publique du projet (« publishable » ou « anon ») : sert uniquement à la connexion des membres. */
export const authConfigured = () => !!(process.env.SUPABASE_URL && process.env.SUPABASE_PUBLISHABLE_KEY);

/**
 * Client Supabase lié à la session du membre (cookies).
 * Dans un composant serveur, les cookies ne peuvent pas être écrits : le proxy s'en charge.
 */
export async function supabaseAuth() {
  // Rendu à la demande : la session est lue à chaque requête (et le client Supabase lit l’heure).
  await connection();
  const store = await cookies();
  return createServerClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Appelé depuis un composant serveur : sans effet, le proxy rafraîchit la session.
        }
      },
    },
  });
}

/**
 * Membre connecté et actif, ou null. Vérifié auprès de Supabase à chaque requête
 * (un compte désactivé perd l'accès immédiatement). Mis en cache le temps d'une requête.
 */
export const getMembre = cache(async (): Promise<Membre | null> => {
  if (!authConfigured()) return null;
  const { data } = await (await supabaseAuth()).auth.getUser();
  if (!data.user) return null;
  const db = supabaseAdmin();
  if (!db) return null;
  const { data: m } = await db
    .from("equipe")
    .select("user_id, email, nom, role, actif, doit_changer_mdp")
    .eq("user_id", data.user.id)
    .maybeSingle();
  if (!m || !m.actif) return null;
  return { id: m.user_id, email: m.email, nom: m.nom, role: m.role, doit_changer_mdp: m.doit_changer_mdp };
});

/** Pour les actions serveur : refuse tout appel sans membre actif (une action peut être appelée en POST direct). */
export async function requireMembre(): Promise<Membre> {
  const m = await getMembre();
  if (!m) throw new Error("Accès refusé");
  return m;
}

export async function requireAdmin(): Promise<Membre> {
  const m = await requireMembre();
  if (m.role !== "admin") throw new Error("Accès réservé aux administrateurs");
  return m;
}
