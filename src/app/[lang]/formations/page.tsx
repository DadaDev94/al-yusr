import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { FormationCards } from "@/components/FormationCards";
import { Pricing } from "@/components/Pricing";

export async function generateMetadata({ params }: PageProps<"/[lang]/formations">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  return { title: (await getDictionary(lang)).formations.title };
}

export default async function FormationsPage({ params }: PageProps<"/[lang]/formations">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);

  return (
    <>
      <section className="bg-vert py-14 text-center text-creme">
        <h1 className="font-display text-4xl font-bold text-or">{dict.formations.title}</h1>
        <p className="mx-auto mt-3 max-w-2xl px-4">{dict.formations.subtitle}</p>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-14">
        <FormationCards lang={lang} dict={dict} detailed />
      </section>
      <Pricing lang={lang} dict={dict} />
    </>
  );
}
