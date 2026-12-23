import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { hasLocale } from "@/i18n/config";
import { authConfigured } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Connexion · Back-office", robots: { index: false } };

export default async function ConnexionPage({ params, searchParams }: PageProps<"/[lang]/admin/connexion">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return (
    <div className="motif-vert flex min-h-[70vh] items-center justify-center px-4 py-16">
      <div className="carte w-full max-w-md p-8">
        <p className="surtitre">
          <span className="losange text-[0.5rem] text-or" />
          Back-office
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold text-vert">Connexion de l&apos;équipe</h1>
        <p className="mt-2 text-sm text-vert-texte/80">Réservé aux membres de l&apos;Institut. Votre compte est créé par un administrateur.</p>
        <Suspense>
          <Formulaire lang={lang} searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function Formulaire({ lang, searchParams }: { lang: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  if (!authConfigured()) {
    return <p className="mt-6 rounded-lg bg-or/20 p-3 text-sm">Connexion indisponible : la clé publique Supabase n&apos;est pas configurée.</p>;
  }
  return <LoginForm lang={lang} suite={typeof sp.suite === "string" ? sp.suite : ""} />;
}
