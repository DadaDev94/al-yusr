"use server";

import { randomInt } from "node:crypto";
import { refresh } from "next/cache";
import type { ActionResult } from "@/lib/admin";
import { requireAdmin, type Role } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase";

/** Mot de passe provisoire lisible (sans caractères ambigus 0/O, 1/l/I), à changer à la première connexion. */
function motDePasseProvisoire() {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const bloc = () => Array.from({ length: 4 }, () => alphabet[randomInt(alphabet.length)]).join("");
  return `${bloc()}-${bloc()}-${bloc()}`;
}

const roleOf = (v: FormDataEntryValue | null): Role | null => (v === "admin" || v === "membre" ? v : null);
const uuid = (v: FormDataEntryValue | null) => (typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v) ? v : null);

function db() {
  const client = supabaseAdmin();
  if (!client) throw new Error("Base de données non connectée");
  return client;
}

/** Il doit toujours rester au moins un administrateur actif. */
async function resteUnAdmin(sauf: string) {
  const { count } = await db()
    .from("equipe")
    .select("*", { count: "exact", head: true })
    .eq("role", "admin")
    .eq("actif", true)
    .neq("user_id", sauf);
  return (count ?? 0) > 0;
}

/** Crée le compte d'un membre de l'équipe avec un mot de passe provisoire affiché une seule fois. */
export async function creerMembre(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireAdmin();
  const nom = String(fd.get("nom") ?? "").trim().slice(0, 120);
  const email = String(fd.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const role = roleOf(fd.get("role")) ?? "membre";
  if (!nom || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, message: "Nom et e-mail valides obligatoires." };

  const password = motDePasseProvisoire();
  const { data, error } = await db().auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { nom } });
  if (error || !data.user) {
    const existe = error?.code === "email_exists" || /already/i.test(error?.message ?? "");
    if (!existe) console.error("[équipe]", error);
    return { ok: false, message: existe ? "Un compte existe déjà avec cet e-mail." : "Création impossible. Réessayez." };
  }
  const { error: e2 } = await db().from("equipe").insert({ user_id: data.user.id, email, nom, role, doit_changer_mdp: true });
  if (e2) {
    console.error("[équipe]", e2);
    await db().auth.admin.deleteUser(data.user.id);
    return { ok: false, message: "Création impossible. Réessayez." };
  }
  refresh();
  return {
    ok: true,
    message: `Compte créé pour ${nom} (${email}). Transmettez-lui ce mot de passe provisoire, par exemple sur WhatsApp : il ne sera plus affiché. Il devra le changer à sa première connexion.`,
    secret: password,
  };
}

/** Change le rôle ou active / désactive un membre. */
export async function modifierMembre(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const moi = await requireAdmin();
  const id = uuid(fd.get("user_id"));
  const role = roleOf(fd.get("role"));
  const actif = fd.get("actif") === "on";
  if (!id || !role) return { ok: false, message: "Données invalides." };
  if (id === moi.id && (role !== "admin" || !actif)) {
    return { ok: false, message: "Vous ne pouvez pas retirer vos propres droits d'administrateur." };
  }
  if ((role !== "admin" || !actif) && !(await resteUnAdmin(id))) {
    return { ok: false, message: "Il doit rester au moins un administrateur actif." };
  }
  const { error } = await db().from("equipe").update({ role, actif }).eq("user_id", id);
  if (error) {
    console.error("[équipe]", error);
    return { ok: false, message: "Enregistrement impossible." };
  }
  refresh();
  return { ok: true, message: "Enregistré." };
}

/** Nouveau mot de passe provisoire (membre qui a oublié le sien). */
export async function reinitialiserMotDePasse(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  await requireAdmin();
  const id = uuid(fd.get("user_id"));
  if (!id) return { ok: false, message: "Données invalides." };
  const password = motDePasseProvisoire();
  const { error } = await db().auth.admin.updateUserById(id, { password });
  if (error) {
    console.error("[équipe]", error);
    return { ok: false, message: "Réinitialisation impossible." };
  }
  await db().from("equipe").update({ doit_changer_mdp: true }).eq("user_id", id);
  refresh();
  return { ok: true, message: "Nouveau mot de passe provisoire, à transmettre directement : il ne sera plus affiché.", secret: password };
}
