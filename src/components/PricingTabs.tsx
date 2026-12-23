"use client";

import { useRef, useState, type KeyboardEvent } from "react";

export type PricingZone = {
  id: "national" | "diaspora";
  label: string;
  note: string;
  saving: string;
  rows: { id: string; name: string; note: string; inscription: string; mensualite: string }[];
};

type Labels = {
  tablist: string;
  formation: string;
  registration: string;
  monthly: string;
  perMonth: string;
  trioBadge: string;
};

/** Onglets Sénégal / International (motif ARIA « tabs » : flèches gauche/droite, Début/Fin). */
export function PricingTabs({ zones, labels }: { zones: PricingZone[]; labels: Labels }) {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (e: KeyboardEvent) => {
    const rtl = document.documentElement.dir === "rtl";
    const next = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }[e.key];
    let i: number | null = null;
    if (next) i = (active + next + zones.length) % zones.length;
    if (e.key === "Home") i = 0;
    if (e.key === "End") i = zones.length - 1;
    if (i === null) return;
    e.preventDefault();
    setActive(i);
    tabs.current[i]?.focus();
  };

  return (
    <div className="mt-10">
      <div role="tablist" aria-label={labels.tablist} className="mx-auto flex w-fit gap-1 rounded-full bg-white p-1.5 shadow-sm ring-1 ring-vert/10">
        {zones.map((z, i) => (
          <button
            key={z.id}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            id={`onglet-${z.id}`}
            role="tab"
            type="button"
            aria-selected={active === i}
            aria-controls={`panneau-${z.id}`}
            tabIndex={active === i ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={onKey}
            className={`rounded-full px-6 py-2.5 font-display text-sm font-bold transition sm:px-8 sm:text-base ${
              active === i ? "bg-vert text-creme shadow" : "text-vert hover:bg-vert/5"
            }`}
          >
            {z.label}
          </button>
        ))}
      </div>

      {zones.map((z, i) => (
        <div
          key={z.id}
          id={`panneau-${z.id}`}
          role="tabpanel"
          aria-labelledby={`onglet-${z.id}`}
          hidden={active !== i}
          className="carte mt-6 overflow-hidden"
        >
          <p className="bg-vert px-5 py-3 text-center text-sm text-creme/90">{z.note}</p>
          <table className="w-full text-sm">
            <caption className="sr-only">{z.label} · {z.note}</caption>
            <thead className="hidden sm:table-header-group">
              <tr className="border-b border-vert/10 text-xs tracking-wide text-vert-texte/70 uppercase">
                <th scope="col" className="px-5 py-3 text-start font-semibold">{labels.formation}</th>
                <th scope="col" className="px-4 py-3 text-end font-semibold">{labels.registration}</th>
                <th scope="col" className="px-5 py-3 text-end font-semibold">{labels.monthly}</th>
              </tr>
            </thead>
            <tbody>
              {z.rows.map((r) => {
                const trio = r.id === "trio";
                return (
                  <tr
                    key={r.id}
                    className={`grid grid-cols-2 gap-x-4 gap-y-1 border-b border-vert/8 px-5 py-3.5 last:border-0 sm:table-row sm:p-0 ${
                      trio ? "bg-or-clair" : "even:bg-creme/50"
                    }`}
                  >
                    <th scope="row" className="col-span-2 text-start font-normal sm:px-5 sm:py-3.5">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-vert">{r.name}</span>
                        {trio && (
                          <span className="rounded-full bg-vert px-2 py-0.5 text-[0.7rem] font-bold text-or">{labels.trioBadge}</span>
                        )}
                      </span>
                      {r.note && <span className="block text-xs text-vert-texte/70">{r.note}</span>}
                      {trio && <span className="mt-1 block text-xs font-medium text-or-texte">{z.saving}</span>}
                    </th>
                    <td className="text-vert-texte/80 sm:px-4 sm:py-3.5 sm:text-end">
                      <span className="block text-[0.7rem] text-vert-texte/60 sm:hidden">{labels.registration}</span>
                      <span dir="ltr" className="whitespace-nowrap">{r.inscription}</span>
                    </td>
                    <td className="text-end sm:px-5 sm:py-3.5">
                      <span className="block text-[0.7rem] text-vert-texte/60 sm:hidden">{labels.monthly}</span>
                      <span dir="ltr" className="whitespace-nowrap font-display text-base font-bold text-vert">{r.mensualite}</span>
                      <span className="text-xs text-vert-texte/60"> {labels.perMonth}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}
