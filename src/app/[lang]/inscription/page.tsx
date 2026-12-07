import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { hasLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { InscriptionForm } from "./InscriptionForm";

export async function generateMetadata({ params }: PageProps<"/[lang]/inscription">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  return { title: (await getDictionary(lang)).form.title };
}

export default async function InscriptionPage({ params, searchParams }: PageProps<"/[lang]/inscription">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-center font-display text-4xl font-bold text-vert">{dict.form.title}</h1>
      <p className="mx-auto mt-3 mb-10 max-w-xl text-center">{dict.form.subtitle}</p>
      <Suspense>
        <FormWithPreselection lang={lang} dict={dict} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function FormWithPreselection({
  lang,
  dict,
  searchParams,
}: {
  lang: Locale;
  dict: Awaited<ReturnType<typeof getDictionary>>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { formation } = await searchParams;
  return (
    <InscriptionForm
      lang={lang}
      t={dict.form}
      formationsDict={dict.formations}
      slots={dict.slots}
      levels={dict.levelsList}
      demoText={dict.demo}
      preselected={typeof formation === "string" ? formation : undefined}
    />
  );
}
