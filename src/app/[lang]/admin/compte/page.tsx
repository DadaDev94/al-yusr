import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { hasLocale } from "@/i18n/config";
import { MDP_MIN } from "@/lib/admin";
import { ActionForm } from "../ActionForm";
import { AdminBar, exigerMembre } from "../AdminBar";
import { changerMotDePasse } from "../session-actions";

export const metadata: Metadata = { title: "Mon compte · Back-office", robots: { index: false } };

export default async function ComptePage({ params }: PageProps<"/[lang]/admin/compte">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Suspense fallback={<p>Chargement…</p>}>
        <Compte lang={lang} />
      </Suspense>
    </div>
  );
}

async function Compte({ lang }: { lang: string }) {
  const membre = await exigerMembre(lang, "compte");
  const champ = "input mt-1";
  return (
    <>
      <AdminBar lang={lang} membre={membre} page="compte" />
      <h1 className="font-display text-3xl font-bold text-vert">Mon compte</h1>
      <p className="mt-2 text-sm">
        {membre.nom} · <span dir="ltr">{membre.email}</span>
      </p>

      {membre.doit_changer_mdp && (
        <p role="alert" className="mt-6 rounded-xl border border-or bg-or-clair p-4 text-sm">
          Vous utilisez un mot de passe provisoire. Choisissez votre propre mot de passe pour accéder au back-office.
        </p>
      )}

      <section className="carte mt-6 p-6">
        <h2 className="font-display text-lg font-bold text-vert">Changer mon mot de passe</h2>
        <p className="mt-1 text-sm text-vert-texte/80">
          Au moins {MDP_MIN} caractères. Une phrase courte et facile à retenir est plus sûre qu&apos;un mot compliqué.
        </p>
        <ActionForm action={changerMotDePasse} submit="Enregistrer le mot de passe" className="mt-4 space-y-4">
          <input type="hidden" name="lang" value={lang} />
          <label className="block">
            <span className="text-sm font-medium">Nouveau mot de passe</span>
            <input name="password" type="password" required minLength={MDP_MIN} maxLength={72} autoComplete="new-password" dir="ltr" className={champ} />
          </label>
          <label className="block">
            <span className="text-sm font-medium">Confirmer le mot de passe</span>
            <input name="confirmation" type="password" required minLength={MDP_MIN} maxLength={72} autoComplete="new-password" dir="ltr" className={champ} />
          </label>
        </ActionForm>
      </section>
    </>
  );
}
