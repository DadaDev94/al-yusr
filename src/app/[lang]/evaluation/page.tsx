import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries";
import { EvaluationForm } from "./EvaluationForm";

export async function generateMetadata({ params }: PageProps<"/[lang]/evaluation">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  return { title: (await getDictionary(lang)).evaluation.title, robots: { index: false } };
}

export default async function EvaluationPage({ params, searchParams }: PageProps<"/[lang]/evaluation">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-center font-display text-4xl font-bold text-vert">{dict.evaluation.title}</h1>
      <p className="mx-auto mt-3 mb-10 max-w-xl text-center">{dict.evaluation.subtitle}</p>
      <Suspense>
        <EvaluationContent lang={lang} dict={dict} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function EvaluationContent({
  lang,
  dict,
  searchParams,
}: {
  lang: Locale;
  dict: Dictionary;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { c } = await searchParams;
  if (typeof c !== "string" || !c) {
    return (
      <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
        <p>{dict.evaluation.missing}</p>
        <Link href={`/${lang}/inscription`} className="btn-primary mt-6">{dict.nav.inscription}</Link>
      </div>
    );
  }

  // Les bonnes réponses ne sont jamais envoyées au navigateur.
  const { questions, ...t } = dict.evaluation;
  return (
    <EvaluationForm
      candidatureId={c}
      t={t}
      questions={questions.map(({ q, options }) => ({ q, options }))}
      demoText={dict.demo}
      serverError={dict.form.errorServer}
    />
  );
}
