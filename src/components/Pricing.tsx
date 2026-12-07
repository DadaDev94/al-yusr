import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { formatFCFA, formations, tarifs, type ZoneTarifaire } from "@/lib/catalog";

export function Pricing({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const zones: ZoneTarifaire[] = ["national", "diaspora"];
  const price = (n: number | null, monthly: boolean) =>
    n === null ? (
      <span className="text-sm italic opacity-70">{dict.pricing.soon}</span>
    ) : (
      <span className="font-display text-lg font-bold">
        {formatFCFA(n, lang)} {monthly && <span className="text-sm font-normal">{dict.pricing.perMonth}</span>}
      </span>
    );

  return (
    <section id="tarifs" className="mx-auto max-w-6xl px-4 py-16">
      <h2 className="text-center font-display text-3xl font-bold text-vert">{dict.pricing.title}</h2>
      <p className="mx-auto mt-3 max-w-2xl text-center">{dict.pricing.subtitle}</p>
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {zones.map((zone) => (
          <div
            key={zone}
            className={`rounded-2xl p-6 shadow-sm ${zone === "national" ? "bg-vert text-creme" : "border border-or bg-white"}`}
          >
            <h3 className={`font-display text-xl font-bold ${zone === "national" ? "text-or" : "text-vert"}`}>
              {dict.pricing[zone]}
            </h3>
            <ul className="mt-5 space-y-3">
              <li className="flex items-center justify-between gap-4 border-b border-current/10 pb-3">
                <span>{dict.pricing.registration}</span>
                {price(tarifs.inscription[zone], false)}
              </li>
              {formations.map((f) => (
                <li key={f} className="flex items-center justify-between gap-4">
                  <span>{dict.formations.items[f].name}</span>
                  {price(tarifs[f][zone], true)}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-6 text-center text-sm opacity-80">{dict.pricing.payment}</p>
    </section>
  );
}
