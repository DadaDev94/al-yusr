import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { FormationCards } from "@/components/FormationCards";
import { Pricing } from "@/components/Pricing";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-vert text-creme">
        <div aria-hidden className="pointer-events-none absolute -end-24 -top-24 h-96 w-96 rounded-full border-[28px] border-or/15" />
        <div aria-hidden className="pointer-events-none absolute -bottom-32 -start-20 h-80 w-80 rounded-full border-[20px] border-creme/5" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-[1.4fr_1fr] md:py-24">
          <div>
            <p className="font-quran text-2xl text-or">{dict.hero.basmala}</p>
            <h1 className="mt-4 font-display text-4xl font-bold leading-tight md:text-5xl">{dict.hero.title}</h1>
            <p className="mt-5 max-w-xl text-lg opacity-90">{dict.hero.subtitle}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={`/${lang}/inscription`} className="btn-gold">{dict.hero.cta}</Link>
              <Link href={`/${lang}/formations`} className="btn-outline">{dict.hero.cta2}</Link>
            </div>
          </div>
          <div className="mx-auto w-64 rounded-[2.5rem] border-4 border-or/40 bg-creme px-8 py-10 shadow-2xl md:w-80">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-officiel.png" alt={dict.meta.title} className="w-full" />
          </div>
        </div>
      </section>

      {/* Verset */}
      <section className="border-b border-or/30 bg-white py-8 text-center">
        <p className="font-quran text-3xl text-vert">{dict.verse.arabic}</p>
        <p className="mt-1 text-sm opacity-80">{dict.verse.translation}</p>
      </section>

      {/* Valeurs */}
      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-16 sm:grid-cols-2 lg:grid-cols-4">
        {dict.values.map((v) => (
          <div key={v.title} className="rounded-2xl bg-white p-6 shadow-sm">
            <span className="losange text-or" />
            <h3 className="mt-3 font-display text-lg font-bold text-vert">{v.title}</h3>
            <p className="mt-2 text-sm">{v.text}</p>
          </div>
        ))}
      </section>

      {/* Formations */}
      <section className="bg-vert-clair/60 py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center font-display text-3xl font-bold text-vert">{dict.formations.title}</h2>
          <p className="mx-auto mt-3 mb-10 max-w-2xl text-center">{dict.formations.subtitle}</p>
          <FormationCards lang={lang} dict={dict} />
        </div>
      </section>

      {/* Étapes */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center font-display text-3xl font-bold text-vert">{dict.steps.title}</h2>
        <ol className="mt-10 grid gap-6 md:grid-cols-4">
          {dict.steps.items.map((s, i) => (
            <li key={s.title} className="relative rounded-2xl border border-or/40 bg-white p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-or font-display font-bold text-vert">
                {(i + 1).toLocaleString(lang === "ar" ? "ar-EG" : lang)}
              </span>
              <h3 className="mt-3 font-display text-lg font-bold text-vert">{s.title}</h3>
              <p className="mt-1 text-sm">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <Pricing lang={lang} dict={dict} />
    </>
  );
}
