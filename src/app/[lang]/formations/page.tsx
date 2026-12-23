import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { FormationCards } from "@/components/FormationCards";
import { Pricing } from "@/components/Pricing";
import { CtaBand } from "@/components/CtaBand";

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
      <section className="motif-or bg-vert py-16 text-center text-creme md:py-20">
        <p className="surtitre text-or!">
          <span className="losange text-[0.5rem]" />
          {dict.formations.eyebrow}
          <span className="losange text-[0.5rem]" />
        </p>
        <h1 className="mt-3 font-display text-4xl font-bold md:text-5xl">{dict.formations.title}</h1>
        <p className="mx-auto mt-4 max-w-2xl px-4 text-lg text-creme/85">{dict.formations.subtitle}</p>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-16">
        <FormationCards lang={lang} dict={dict} detailed />
      </section>
      <Pricing lang={lang} dict={dict} />
      <CtaBand lang={lang} dict={dict} />
    </>
  );
}
