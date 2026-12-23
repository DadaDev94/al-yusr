import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { hasLocale } from "@/i18n/config";
import { supabaseAdmin } from "@/lib/supabase";
import { ActionForm } from "../ActionForm";
import { AdminBar, exigerMembre } from "../AdminBar";
import { creerMembre, modifierMembre, reinitialiserMotDePasse } from "./actions";

export const metadata: Metadata = { title: "Équipe · Back-office", robots: { index: false } };

type Ligne = {
  user_id: string;
  email: string;
  nom: string;
  role: "admin" | "membre";
  actif: boolean;
  doit_changer_mdp: boolean;
  created_at: string;
};

export default async function EquipePage({ params }: PageProps<"/[lang]/admin/equipe">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <Suspense fallback={<p>Chargement…</p>}>
        <Equipe lang={lang} />
      </Suspense>
    </div>
  );
}

const field = "rounded-lg border border-vert/20 bg-white px-2 py-1.5 text-sm";

async function Equipe({ lang }: { lang: string }) {
  const moi = await exigerMembre(lang, "equipe", { adminSeulement: true });
  const { data, error } = await supabaseAdmin()!
    .from("equipe")
    .select("user_id, email, nom, role, actif, doit_changer_mdp, created_at")
    .order("created_at");
  const membres = (data ?? []) as Ligne[];

  return (
    <>
      <AdminBar lang={lang} membre={moi} page="equipe" />
      <h1 className="font-display text-3xl font-bold text-vert">Équipe</h1>
      <p className="mt-2 text-sm text-vert-texte/80">
        Chaque personne a son propre compte. <strong>Administrateur</strong> : gère aussi l&apos;équipe.{" "}
        <strong>Membre</strong> : suit les candidats et les cohortes. Un compte désactivé perd l&apos;accès immédiatement.
      </p>

      <details className="mt-6 rounded-2xl border border-or/40 bg-creme p-5" open={membres.length < 2}>
        <summary className="cursor-pointer font-semibold text-vert">+ Ajouter une personne</summary>
        <ActionForm action={creerMembre} submit="Créer le compte" className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
          <label className="text-xs">
            Nom affiché *
            <input name="nom" required maxLength={120} placeholder="Oustaz Ibrahima" className={`${field} block w-full`} />
          </label>
          <label className="text-xs">
            E-mail *
            <input name="email" type="email" required dir="ltr" className={`${field} block w-full`} />
          </label>
          <label className="text-xs">
            Rôle
            <select name="role" defaultValue="membre" className={`${field} block`}>
              <option value="membre">Membre</option>
              <option value="admin">Administrateur</option>
            </select>
          </label>
        </ActionForm>
        <p className="mt-3 text-xs text-vert-texte/70">
          Un mot de passe provisoire s&apos;affiche une seule fois après la création : transmettez-le à la personne (par exemple sur WhatsApp).
          Elle devra le remplacer à sa première connexion.
        </p>
      </details>

      {error && <p className="mt-6 text-red-700">Erreur : {error.message}</p>}

      <ul className="mt-6 space-y-4">
        {membres.map((m) => {
          const estMoi = m.user_id === moi.id;
          return (
            <li key={m.user_id} className={`carte p-5 ${m.actif ? "" : "opacity-60"}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p>
                  <span className="font-display text-lg font-bold text-vert">{m.nom}</span>
                  {estMoi && <span className="ms-2 text-xs text-vert-texte/70">(vous)</span>}
                  <span dir="ltr" className="ms-2 text-sm text-vert-texte/80">{m.email}</span>
                </p>
                <p className="text-xs text-vert-texte/70">
                  {!m.actif ? "Désactivé" : m.doit_changer_mdp ? "Mot de passe provisoire à changer" : "Actif"} · ajouté le{" "}
                  {new Date(m.created_at).toLocaleDateString("fr-FR")}
                </p>
              </div>
              <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-3">
                <ActionForm action={modifierMembre} submit="Enregistrer" className="flex flex-wrap items-end gap-3">
                  <input type="hidden" name="user_id" value={m.user_id} />
                  <label className="text-xs">
                    Rôle
                    <select name="role" defaultValue={m.role} disabled={estMoi} className={`${field} block`}>
                      <option value="membre">Membre</option>
                      <option value="admin">Administrateur</option>
                    </select>
                    {estMoi && <input type="hidden" name="role" value={m.role} />}
                  </label>
                  <label className="flex items-center gap-2 pb-2 text-sm">
                    <input type="checkbox" name="actif" defaultChecked={m.actif} disabled={estMoi} className="h-4 w-4 accent-vert" />
                    Accès actif
                    {estMoi && <input type="hidden" name="actif" value="on" />}
                  </label>
                </ActionForm>
                {!estMoi && (
                  <ActionForm
                    action={reinitialiserMotDePasse}
                    submit="Réinitialiser le mot de passe"
                    confirm={`Créer un nouveau mot de passe provisoire pour ${m.nom} ? L'ancien ne fonctionnera plus.`}
                    buttonClassName="rounded-full border border-vert/20 px-3 py-1.5 text-xs font-semibold text-vert hover:bg-vert/5"
                  >
                    <input type="hidden" name="user_id" value={m.user_id} />
                  </ActionForm>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
