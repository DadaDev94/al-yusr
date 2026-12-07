import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Client Supabase côté serveur avec la clé « service role ».
 * Ne jamais l'importer dans un composant client.
 * Retourne null tant que les variables d'environnement ne sont pas définies (mode démonstration).
 */
export function supabaseAdmin(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export const EVALUATIONS_BUCKET = "evaluations";
