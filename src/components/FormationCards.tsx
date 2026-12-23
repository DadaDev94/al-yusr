import Link from "next/link";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { formations, requiresAdmission, requiresEvaluation, trioModules } from "@/lib/catalog";

export function FormationCards({ lang, dict, detailed = false }: { lang: Locale; dict: Dictionary; detailed?: boolean }) {
  return (
    <div className="grid gap-6 md:grid-cols-3">
      {formations.map((id) => {
        const f = dict.formations.items[id];
        const featured = id === "trio";
        return (
          <article
            key={id}
            className={`flex flex-col rounded-2xl p-6 shadow-sm ${featured ? "bg-vert text-creme md:-translate-y-2" : "bg-white"}`}
          >
            <span className={`losange ${featured ? "text-or" : "text-vert"}`} />
            <h3 className={`mt-4 font-display text-xl font-bold ${featured ? "text-or" : "text-vert"}`}>{f.name}</h3>
            {f.note && id !== "trio" && <p className="text-sm opacity-75">{f.note}</p>}
            <p className="mt-2">{f.short}</p>

            {id === "trio" && (
              <ul className="mt-4 space-y-1.5 text-sm">
                {trioModules.map((m) => (
                  <li key={m} className="flex gap-2">
                    <span className="losange mt-1.5 shrink-0 text-[0.6rem] text-or" />
                    {dict.formations.items[m].name}
                  </li>
                ))}
                <li className="pt-1 italic opacity-80">{dict.formations.chooseModules}</li>
              </ul>
            )}

            {detailed && (
              <div className="mt-4 rounded-xl bg-current/5 p-4 text-sm">
                <p className="font-semibold">{dict.formations.forYou}</p>
                <p className="mt-1">{f.forYou}</p>
              </div>
            )}

            {requiresAdmission.includes(id) && (
              <p className="mt-4 text-sm">
                <span className="rounded-full bg-or/25 px-3 py-1">{dict.formations.admissionRequired}</span>
              </p>
            )}
            {requiresEvaluation.includes(id) && (
              <p className="mt-4 text-sm">
                <span className="rounded-full bg-or/25 px-3 py-1">{dict.formations.evaluationRequired}</span>
              </p>
            )}
            {detailed && requiresEvaluation.includes(id) && <p className="mt-3 text-xs opacity-80">{dict.formations.levels}</p>}

            <Link href={`/${lang}/inscription?formation=${id}`} className="mt-auto pt-6">
              <span className={featured ? "btn-gold w-full" : "btn-primary w-full"}>{dict.nav.inscription}</span>
            </Link>
          </article>
        );
      })}
    </div>
  );
}
