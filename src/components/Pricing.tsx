import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { formatPrix, formations, tarifs, type ZoneTarifaire } from "@/lib/catalog";

export function Pricing({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const zones: ZoneTarifaire[] = ["national", "diaspora"];
  const p = dict.pricing;

  return (
    <section id="tarifs" className="mx-auto max-w-6xl px-4 py-16">
      <h2 className="text-center font-display text-3xl font-bold text-vert">{p.title}</h2>
      <p className="mx-auto mt-3 max-w-2xl text-center">{p.subtitle}</p>
      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        {zones.map((zone) => (
          <div key={zone} className="overflow-hidden rounded-2xl bg-vert text-creme shadow-sm">
            <div className="px-6 pt-6">
              <h3 className="font-display text-2xl font-bold">
                <span className="rounded-lg bg-or px-3 py-1 text-vert">{p[zone]}</span>
              </h3>
              <p className="mt-3 text-sm opacity-80">{zone === "national" ? p.nationalNote : p.diasporaNote}</p>
            </div>
            <table className="mt-4 w-full text-sm">
              <thead>
                <tr className="text-xs uppercase tracking-wider text-or">
                  <th className="px-6 py-2 text-start font-semibold">{p.formation}</th>
                  <th className="px-2 py-2 text-end font-semibold">{p.registration}</th>
                  <th className="px-6 py-2 text-end font-semibold">{p.monthly}</th>
                </tr>
              </thead>
              <tbody>
                {formations.map((f) => {
                  const item = dict.formations.items[f];
                  const t = tarifs[f][zone];
                  return (
                    <tr key={f} className={`border-t border-creme/10 ${f === "trio" ? "bg-creme/10" : ""}`}>
                      <td className="px-6 py-2.5">
                        <span className="font-semibold">{item.name}</span>
                        {item.note && <span className="block text-xs opacity-70">{item.note}</span>}
                      </td>
                      <td className="whitespace-nowrap px-2 py-2.5 text-end font-display font-bold text-or">
                        <span dir="ltr">{formatPrix(t.inscription, zone, lang)}</span>
                      </td>
                      <td className="whitespace-nowrap px-6 py-2.5 text-end font-display font-bold text-or">
                        <span dir="ltr">{formatPrix(t.mensualite, zone, lang)}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ))}
      </div>
      <p className="mt-6 text-center text-sm opacity-80">{p.payment}</p>
    </section>
  );
}
