"use server";

import { redirect } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { MDP_MIN, type ActionResult } from "@/lib/admin";
import { authConfigured, requireMembre, supabaseAuth } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase";



const langOf = (fd: FormData) => {
  const l = String(fd.get("lang") ?? "");
  return hasLocale(l) ? l : "fr";
};

/** Connexion par e-mail et mot de passe. Seuls les membres actifs de l'équipe entrent. */
export async function connexion(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const lang = langOf(fd);
  if (!authConfigured()) return { ok: false, message: "Connexion indisponible : configuration Supabase incomplète." };
  const email = String(fd.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const password = String(fd.get("password") ?? "").slice(0, 200);
  if (!email || !password) return { ok: false, message: "Saisissez votre e-mail et votre mot de passe." };

  const supabase = await supabaseAuth();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    const tropDEssais = error?.status === 429;
    return { ok: false, message: tropDEssais ? "Trop de tentatives. Réessayez dans quelques minutes." : "E-mail ou mot de passe incorrect." };
  }

  const db = supabaseAdmin();
  const { data: m } = db
    ? await db.from("equipe").select("actif, doit_changer_mdp").eq("user_id", data.user.id).maybeSingle()
    : { data: null };
  if (!m || !m.actif) {
    await supabase.auth.signOut();
    return { ok: false, message: "Ce compte n'a pas accès au back-office. Contactez un administrateur." };
  }

  // Retour vers la page demandée, uniquement à l'intérieur du back-office (pas de redirection ouverte).
  const suite = String(fd.get("suite") ?? "");
  const dansBackOffice = suite.startsWith(`/${lang}/admin`) && !suite.startsWith("//") && !suite.includes("/connexion");
  redirect(m.doit_changer_mdp ? `/${lang}/admin/compte` : dansBackOffice ? suite : `/${lang}/admin`);
}

export async function deconnexion(fd: FormData) {
  const lang = langOf(fd);
  if (authConfigured()) await (await supabaseAuth()).auth.signOut();
  redirect(`/${lang}/admin/connexion`);
}

/** Le membre remplace son mot de passe (obligatoire après un mot de passe provisoire). */
export async function changerMotDePasse(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const membre = await requireMembre();
  const lang = langOf(fd);
  const mdp = String(fd.get("password") ?? "");
  const confirmation = String(fd.get("confirmation") ?? "");
  if (mdp.length < MDP_MIN) return { ok: false, message: `Au moins ${MDP_MIN} caractères.` };
  if (mdp.length > 72) return { ok: false, message: "72 caractères au maximum." };
  if (mdp !== confirmation) return { ok: false, message: "Les deux mots de passe ne correspondent pas." };

  const { error } = await (await supabaseAuth()).auth.updateUser({ password: mdp });
  if (error) {
    console.error("[compte]", error);
    return {
      ok: false,
      message: error.code === "same_password" ? "Choisissez un mot de passe différent de l'actuel." : "Changement impossible. Réessayez.",
    };
  }
  await supabaseAdmin()?.from("equipe").update({ doit_changer_mdp: false }).eq("user_id", membre.id);
  if (membre.doit_changer_mdp) redirect(`/${lang}/admin`);
  return { ok: true, message: "Mot de passe modifié." };
}
