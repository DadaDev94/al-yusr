import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { politique } from "@/content/confidentialite";
import { formatPhone } from "@/lib/whatsapp";

export async function generateMetadata({ params }: PageProps<"/[lang]/confidentialite">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  return { title: politique[lang].titre, alternates: { canonical: `/${lang}/confidentialite` } };
}

export default async function ConfidentialitePage({ params }: PageProps<"/[lang]/confidentialite">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const p = politique[lang];
  const telephone = formatPhone();
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 md:py-16">
      <h1 className="font-display text-4xl font-bold text-vert">{p.titre}</h1>
      <p className="mt-2 text-sm text-vert-texte/60">{p.maj}</p>
      <p className="mt-6 text-lg">{p.intro}</p>
      {p.sections.map((s) => (
        <section key={s.titre} className="mt-10">
          <h2 className="font-display text-xl font-bold text-vert">{s.titre}</h2>
          {s.paragraphes.map((texte, i) => (
            <p key={i} className="mt-3 leading-relaxed text-vert-texte/90">
              {texte.split("{whatsapp}").flatMap((part, j) => (j === 0 ? [part] : [<span key={j} dir="ltr" className="whitespace-nowrap">{telephone}</span>, part]))}
            </p>
          ))}
        </section>
      ))}
    </article>
  );
}
