import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CircleAlert, KeyRound, Save, ShieldCheck, UserPlus } from "lucide-react";
import { hasLocale } from "@/i18n/config";
import { supabaseAdmin } from "@/lib/supabase";
import { EnTetePage, EtatVide, SqueletteEnTete, SqueletteListe } from "@/components/admin/ui";
import { ActionForm } from "../ActionForm";
import { exigerMembre } from "../AdminBar";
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
    <Suspense
      fallback={
        <div role="status" aria-label="Chargement…">
          <SqueletteEnTete />
          <SqueletteListe n={3} />
        </div>
      }
    >
      <Equipe lang={lang} />
    </Suspense>
  );
}

async function Equipe({ lang }: { lang: string }) {
  const moi = await exigerMembre(lang, "equipe", { adminSeulement: true });
  const { data, error } = await supabaseAdmin()!
    .from("equipe")
    .select("user_id, email, nom, role, actif, doit_changer_mdp, created_at")
    .order("created_at");
  const membres = (data ?? []) as Ligne[];

  return (
    <>
      <EnTetePage
        titre="Équipe"
        description={
          <>
            Chaque personne a son propre compte. <strong className="font-semibold text-vert">Administrateur</strong> : gère aussi l&apos;équipe.{" "}
            <strong className="font-semibold text-vert">Membre</strong> : suit les candidats et les cohortes. Un compte désactivé perd l&apos;accès immédiatement.
          </>
        }
      />

      <section className="bo-carte mb-8 p-5">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-vert">
          <UserPlus className="h-[18px] w-[18px] text-or-fonce" aria-hidden />
          Ajouter une personne
        </h2>
        <ActionForm
          action={creerMembre}
          submit="Créer le compte"
          icone={<UserPlus className="h-4 w-4" aria-hidden />}
          reinitialiser
          className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_12rem_auto] lg:items-end"
        >
          <label>
            <span className="bo-label">Nom affiché *</span>
            <input name="nom" required maxLength={120} placeholder="Oustaz Ibrahima" className="bo-champ" />
          </label>
          <label>
            <span className="bo-label">E-mail *</span>
            <input name="email" type="email" required dir="ltr" className="bo-champ" />
          </label>
          <label>
            <span className="bo-label">Rôle</span>
            <select name="role" defaultValue="membre" className="bo-champ">
              <option value="membre">Membre</option>
              <option value="admin">Administrateur</option>
            </select>
          </label>
        </ActionForm>
        <p className="mt-3 text-xs text-vert-texte/60">
          Un mot de passe provisoire s&apos;affiche une seule fois après la création : transmettez-le à la personne (par exemple sur WhatsApp). Elle devra le
          remplacer à sa première connexion.
        </p>
      </section>

      {error && <EtatVide icone={CircleAlert} titre="Équipe indisponible" texte={`Erreur : ${error.message}`} />}

      <ul className="space-y-3">
        {membres.map((m) => {
          const estMoi = m.user_id === moi.id;
          const initiales = m.nom.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("");
          const etat = !m.actif
            ? { label: "Désactivé", classe: "bg-[#f7e4e1] text-[#8c2f25]" }
            : m.doit_changer_mdp
              ? { label: "Mot de passe provisoire à changer", classe: "bg-or-clair text-or-texte" }
              : { label: "Actif", classe: "bg-vert-clair text-vert" };
          return (
            <li key={m.user_id} className={`bo-carte p-5 ${m.actif ? "" : "opacity-70"}`}>
              <div className="flex flex-wrap items-start gap-3">
                <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-creme font-display text-sm font-bold text-vert">
                  {initiales}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-base font-bold text-vert">{m.nom}</span>
                    {estMoi && <span className="text-xs text-vert-texte/60">(vous)</span>}
                    <span className={`bo-badge ${m.role === "admin" ? "bg-vert text-creme" : "bg-creme text-vert"}`}>
                      {m.role === "admin" && <ShieldCheck className="h-3 w-3" aria-hidden />}
                      {m.role === "admin" ? "Administrateur" : "Membre"}
                    </span>
                    <span className={`bo-badge ${etat.classe}`}>{etat.label}</span>
                  </p>
                  <p dir="ltr" className="mt-0.5 text-start text-sm text-vert-texte/70">
                    {m.email}
                  </p>
                  <p className="text-xs text-vert-texte/50">Ajouté le {new Date(m.created_at).toLocaleDateString("fr-FR")}</p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-3 border-t border-bord pt-4">
                <ActionForm
                  action={modifierMembre}
                  submit="Enregistrer"
                  icone={<Save className="h-3.5 w-3.5" aria-hidden />}
                  buttonClassName="bo-btn-petit"
                  className="flex flex-wrap items-end gap-3"
                >
                  <input type="hidden" name="user_id" value={m.user_id} />
                  <label className="w-44">
                    <span className="bo-label">Rôle</span>
                    <select name="role" defaultValue={m.role} disabled={estMoi} className="bo-champ" title={estMoi ? "Vous ne pouvez pas changer votre propre rôle" : undefined}>
                      <option value="membre">Membre</option>
                      <option value="admin">Administrateur</option>
                    </select>
                    {estMoi && <input type="hidden" name="role" value={m.role} />}
                  </label>
                  <label className={`flex h-10 items-center gap-2 text-sm ${estMoi ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}>
                    <input type="checkbox" name="actif" defaultChecked={m.actif} disabled={estMoi} className="h-4 w-4 accent-vert" />
                    Accès actif
                    {estMoi && <input type="hidden" name="actif" value="on" />}
                  </label>
                </ActionForm>
                {!estMoi && (
                  <ActionForm
                    action={reinitialiserMotDePasse}
                    submit="Réinitialiser le mot de passe"
                    icone={<KeyRound className="h-3.5 w-3.5" aria-hidden />}
                    confirm={`Créer un nouveau mot de passe provisoire pour ${m.nom} ? L'ancien ne fonctionnera plus.`}
                    buttonClassName="bo-btn-petit"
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
