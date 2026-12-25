import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, CircleAlert } from "lucide-react";
import { hasLocale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries";
import { EtatVide, SqueletteListe } from "@/components/admin/ui";
import { exigerMembre } from "../AdminBar";
import { FicheCandidat } from "../candidats/FicheCandidat";
import { chargerDonnees, urlsAudio } from "../donnees";

export const metadata: Metadata = { title: "Fiche candidat · Back-office", robots: { index: false } };

export default async function CandidatPage({ params, searchParams }: PageProps<"/[lang]/admin/candidat">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <Suspense
      fallback={
        <div role="status" aria-label="Chargement…">
          <div className="bo-skel mb-6 h-4 w-40" />
          <SqueletteListe n={1} />
        </div>
      }
    >
      <Fiche dict={dict} lang={lang} searchParams={searchParams} />
    </Suspense>
  );
}

async function Fiche({
  dict,
  lang,
  searchParams,
}: {
  dict: Dictionary;
  lang: string;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await exigerMembre(lang, "candidats");
  const sp = await searchParams;
  const id = typeof sp.id === "string" ? sp.id : "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  // Retour à la liste avec les mêmes filtres (uniquement une requête « ?… », jamais une autre adresse).
  const retour = typeof sp.retour === "string" && sp.retour.startsWith("?") ? sp.retour : "";

  const d = await chargerDonnees();
  if (!d.ok) return <EtatVide icone={CircleAlert} titre="Données indisponibles" texte={d.erreur} />;
  const r = d.rows.find((x) => x.id === id);
  if (!r) notFound();
  const signed = await urlsAudio(d.db, [r]);
  const cohorteById = new Map(d.cohortes.map((c) => [c.id, c]));
  const nomFormation = (f: string) => (dict.formations.items as Record<string, { name: string }>)[f]?.name ?? f;

  return (
    <>
      <Link href={`/${lang}/admin/candidats${retour}`} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-vert-texte/70 hover:text-vert">
        <ArrowLeft className="h-4 w-4 rtl:-scale-x-100" aria-hidden />
        Candidats
      </Link>
      <FicheCandidat r={r} dict={dict} cohorteById={cohorteById} signed={signed} nomFormation={nomFormation} />
    </>
  );
}
