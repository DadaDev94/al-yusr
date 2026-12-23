import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { FormationCards } from "@/components/FormationCards";
import { Pricing } from "@/components/Pricing";
import { SectionHeading } from "@/components/SectionHeading";
import { CtaBand } from "@/components/CtaBand";
import { IconCheck, IconEvaluation, IconFleche, IconGroupe, IconHorloge, IconMessage } from "@/components/icons";
import { HERO_PHOTO } from "@/lib/site";

const iconesAvantages = [IconGroupe, IconEvaluation, IconHorloge, IconMessage];

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const chiffre = (n: number) => n.toLocaleString(lang === "ar" ? "ar-EG" : lang);

  return (
    <>
      {/* Hero */}
      <section className="motif-or relative overflow-hidden bg-vert text-creme">
        <div aria-hidden className="pointer-events-none absolute -end-40 -top-40 h-[34rem] w-[34rem] rounded-full border border-or/15" />
        <div aria-hidden className="pointer-events-none absolute -end-24 -top-24 h-[26rem] w-[26rem] rounded-full border border-or/10" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 md:grid-cols-[1.25fr_1fr] md:py-24">
          <div>
            <p className="font-quran text-2xl text-or md:text-3xl">{dict.hero.basmala}</p>
            <p className="surtitre mt-5 text-or/90!">
              <span className="losange text-[0.5rem]" />
              {dict.hero.eyebrow}
            </p>
            <h1 className="mt-3 font-display text-4xl leading-[1.1] font-bold text-balance md:text-5xl lg:text-[3.4rem]">
              {dict.hero.title}
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-creme/85">{dict.hero.subtitle}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href={`/${lang}/inscription`} className="btn-gold px-8! text-base">
                {dict.hero.cta}
                <IconFleche className="h-4 w-4" />
              </Link>
              <Link href={`/${lang}/formations`} className="btn-outline px-8! text-base">
                {dict.hero.cta2}
              </Link>
            </div>
            <ul className="mt-10 grid grid-cols-2 gap-x-6 gap-y-3 text-sm text-creme/85 sm:flex sm:flex-wrap">
              {dict.hero.chips.map((c) => (
                <li key={c} className="flex items-center gap-2">
                  <IconCheck className="h-4 w-4 shrink-0 text-or" />
                  {c}
                </li>
              ))}
            </ul>
          </div>

          {/* Visuel : arche (photo de l'Institut si fournie, sinon le logo officiel) */}
          <div className="relative mx-auto w-full max-w-[14.5rem] sm:max-w-[18rem] md:max-w-[22rem]">
            <div className="arche relative aspect-[4/5] overflow-hidden bg-creme shadow-2xl outline-1 outline-offset-[10px] outline-or/45 outline-solid">
              {HERO_PHOTO ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={HERO_PHOTO} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="motif-vert flex h-full flex-col items-center justify-center px-7 pt-8 md:px-10 md:pt-10">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/brand/logo-officiel.png" alt={dict.meta.title} width={239} height={310} className="w-full max-w-[13rem]" />
                </div>
              )}
            </div>
            <div className="absolute -start-4 bottom-8 hidden items-center gap-3 rounded-2xl bg-white sm:flex px-4 py-3 text-vert shadow-xl md:-start-10">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-or-clair text-or-texte">
                <IconGroupe className="h-5 w-5" />
              </span>
              <span className="leading-tight">
                <span className="block font-display text-lg font-bold">{dict.hero.badgeTitle}</span>
                <span className="block text-xs text-vert-texte/75">{dict.hero.badgeText}</span>
              </span>
            </div>
            <div className="absolute -end-3 top-10 hidden rounded-full bg-or px-4 py-2 sm:block text-xs font-bold text-vert shadow-lg md:-end-6">
              {dict.hero.live}
            </div>
          </div>
        </div>
      </section>

      {/* Verset */}
      <section className="border-b border-or/25 bg-white py-10 text-center">
        <div aria-hidden className="mx-auto mb-4 flex w-40 items-center gap-3 text-or">
          <span className="h-px flex-1 bg-or/50" />
          <span className="losange text-[0.55rem]" />
          <span className="h-px flex-1 bg-or/50" />
        </div>
        <p lang="ar" dir="rtl" className="font-quran text-3xl text-vert md:text-4xl">{dict.verse.arabic}</p>
        <p className="mx-auto mt-2 max-w-xl px-4 text-sm text-vert-texte/80">{dict.verse.translation}</p>
      </section>

      {/* Avantages */}
      <section aria-labelledby="avantages-titre" className="mx-auto max-w-6xl px-4 py-14 md:py-20">
        <SectionHeading id="avantages-titre" eyebrow={dict.advantages.eyebrow} title={dict.advantages.title} />
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {dict.values.map((v, i) => {
            const Icone = iconesAvantages[i] ?? IconCheck;
            return (
              <li key={v.title} className="carte carte-survol flex gap-4 p-5 sm:block sm:p-6">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-vert text-or">
                  <Icone className="h-6 w-6" />
                </span>
                <div>
                  <h3 className="font-display text-lg font-bold text-vert sm:mt-5">{v.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-vert-texte/85 sm:mt-2">{v.text}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Formations */}
      <section aria-labelledby="formations-titre" className="bg-vert-clair/60 py-20">
        <div className="mx-auto max-w-6xl px-4">
          <SectionHeading
            id="formations-titre"
            eyebrow={dict.formations.eyebrow}
            title={dict.formations.title}
            subtitle={dict.formations.subtitle}
          />
          <div className="mt-12">
            <FormationCards lang={lang} dict={dict} />
          </div>
          <p className="mt-10 text-center">
            <Link href={`/${lang}/formations`} className="inline-flex items-center gap-2 font-semibold text-vert underline-offset-4 hover:underline">
              {dict.formations.seeAll}
              <IconFleche className="h-4 w-4" />
            </Link>
          </p>
        </div>
      </section>

      {/* Parcours d'inscription : horizontal sur ordinateur, vertical sur mobile */}
      <section aria-labelledby="etapes-titre" className="mx-auto max-w-6xl px-4 py-20">
        <SectionHeading id="etapes-titre" eyebrow={dict.steps.eyebrow} title={dict.steps.title} />
        <ol className="relative mt-14 grid gap-8 md:grid-cols-4 md:gap-6">
          <span aria-hidden className="absolute start-6 top-6 bottom-6 w-px bg-or/50 md:inset-x-[12.5%] md:top-6 md:bottom-auto md:h-px md:w-auto" />
          {dict.steps.items.map((s, i) => {
            const dernier = i === dict.steps.items.length - 1;
            return (
              <li key={s.title} className="relative flex gap-5 md:flex-col md:items-center md:text-center">
                <span
                  className={`relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full font-display text-lg font-bold ring-8 ring-creme ${
                    dernier ? "bg-vert text-or" : "bg-or text-vert"
                  }`}
                >
                  {chiffre(i + 1)}
                </span>
                <div>
                  <h3 className="font-display text-lg font-bold text-vert md:mt-2">{s.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-vert-texte/85">{s.text}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <Pricing lang={lang} dict={dict} />
      <CtaBand lang={lang} dict={dict} />
    </>
  );
}
