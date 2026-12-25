import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { KeyRound, Save, TriangleAlert } from "lucide-react";
import { hasLocale } from "@/i18n/config";
import { MDP_MIN } from "@/lib/admin";
import { EnTetePage, SqueletteEnTete } from "@/components/admin/ui";
import { ActionForm } from "../ActionForm";
import { exigerMembre } from "../AdminBar";
import { changerMotDePasse } from "../session-actions";

export const metadata: Metadata = { title: "Mon compte · Back-office", robots: { index: false } };

export default async function ComptePage({ params }: PageProps<"/[lang]/admin/compte">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return (
    <Suspense
      fallback={
        <div role="status" aria-label="Chargement…">
          <SqueletteEnTete />
          <div className="bo-skel h-64 w-full max-w-2xl" />
        </div>
      }
    >
      <Compte lang={lang} />
    </Suspense>
  );
}

async function Compte({ lang }: { lang: string }) {
  const membre = await exigerMembre(lang, "compte");
  return (
    <div className="max-w-2xl">
      <EnTetePage
        titre="Mon compte"
        description={
          <>
            {membre.nom} · <span dir="ltr">{membre.email}</span> · {membre.role === "admin" ? "Administrateur" : "Membre"}
          </>
        }
      />

      {membre.doit_changer_mdp && (
        <p role="alert" className="mb-6 flex items-start gap-3 rounded-xl border border-or bg-or-clair/70 p-4 text-sm">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-or-texte" aria-hidden />
          Vous utilisez un mot de passe provisoire. Choisissez votre propre mot de passe pour accéder au back-office.
        </p>
      )}

      <section className="bo-carte p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-vert">
          <KeyRound className="h-[18px] w-[18px] text-or-fonce" aria-hidden />
          Changer mon mot de passe
        </h2>
        <p className="mt-1 text-sm text-vert-texte/70">
          Au moins {MDP_MIN} caractères. Une phrase courte et facile à retenir est plus sûre qu&apos;un mot compliqué.
        </p>
        <ActionForm
          action={changerMotDePasse}
          submit="Enregistrer le mot de passe"
          icone={<Save className="h-4 w-4" aria-hidden />}
          reinitialiser
          className="mt-5 space-y-4"
        >
          <input type="hidden" name="lang" value={lang} />
          <label className="block">
            <span className="bo-label">Nouveau mot de passe</span>
            <input name="password" type="password" required minLength={MDP_MIN} maxLength={72} autoComplete="new-password" dir="ltr" className="bo-champ" />
          </label>
          <label className="block">
            <span className="bo-label">Confirmer le mot de passe</span>
            <input name="confirmation" type="password" required minLength={MDP_MIN} maxLength={72} autoComplete="new-password" dir="ltr" className="bo-champ" />
          </label>
        </ActionForm>
      </section>
    </div>
  );
}
