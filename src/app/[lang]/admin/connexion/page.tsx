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
    <main className="grid min-h-screen lg:grid-cols-[1fr_1.1fr]">
      {/* Panneau d'identité (grand écran) */}
      <div className="motif-or relative hidden flex-col justify-between bg-vert p-12 text-creme lg:flex">
        <a href={`/${lang}`} className="inline-flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-creme">
            <img src="/brand/logo-symbol.svg" alt="" width={32} height={32} className="h-8 w-8" />
          </span>
          <span className="leading-tight">
            <span className="block font-display text-lg font-bold">Al-Yusr</span>
            <span className="block text-xs text-or">Institut islamique</span>
          </span>
        </a>
        <div className="max-w-sm">
          <p className="font-display text-3xl leading-snug font-bold">Le back-office de l&apos;équipe pédagogique.</p>
          <p className="mt-4 text-sm leading-relaxed text-creme/70">Candidats, constitution des cohortes, présences, devoirs et accès des élèves.</p>
        </div>
        <p className="text-xs text-creme/50">Institut Islamique Al-Yusr</p>
      </div>

      <div className="flex items-center justify-center bg-creme px-4 py-12 sm:px-8">
        <div className="w-full max-w-sm">
          <span className="mb-8 flex h-12 w-12 items-center justify-center rounded-xl bg-vert lg:hidden">
            <img src="/brand/logo-symbol.svg" alt="" width={34} height={34} className="h-8 w-8 rounded-md bg-creme p-0.5" />
          </span>
          <p className="text-xs font-semibold tracking-[0.14em] text-or-texte uppercase">Back-office</p>
          <h1 className="mt-2 font-display text-2xl font-bold text-vert">Connexion de l&apos;équipe</h1>
          <p className="mt-2 text-sm text-vert-texte/70">Réservé aux membres de l&apos;Institut. Votre compte est créé par un administrateur.</p>
          <Suspense fallback={<div className="bo-skel mt-6 h-56 w-full" />}>
            <Formulaire lang={lang} searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}

async function Formulaire({ lang, searchParams }: { lang: string; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  if (!authConfigured()) {
    return <p className="mt-6 rounded-lg border border-or bg-or-clair/70 p-3 text-sm">Connexion indisponible : la clé publique Supabase n&apos;est pas configurée.</p>;
  }
  return <LoginForm lang={lang} suite={typeof sp.suite === "string" ? sp.suite : ""} />;
}
