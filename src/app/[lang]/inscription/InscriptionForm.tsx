"use client";

import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import {
  countries,
  creneaux,
  formations,
  niveaux,
  requiresEvaluation,
  trioModules,
  zoneFromCountry,
  type FormationId,
} from "@/lib/catalog";
import { submitInscription, type InscriptionState } from "./actions";

type Props = {
  lang: Locale;
  t: Dictionary["form"];
  formationsDict: Dictionary["formations"];
  slots: Dictionary["slots"];
  levels: Dictionary["levelsList"];
  demoText: string;
  preselected?: string;
};

export function InscriptionForm({ lang, t, formationsDict, slots, levels, demoText, preselected }: Props) {
  const [state, action, pending] = useActionState<InscriptionState, FormData>(submitInscription, { status: "idle" });
  const [pays, setPays] = useState("SN");
  const [chosen, setChosen] = useState<Set<FormationId>>(
    () => new Set((formations as readonly string[]).includes(preselected ?? "") ? [preselected as FormationId] : []),
  );

  const countryName = useMemo(() => {
    const dn = new Intl.DisplayNames([lang], { type: "region" });
    return (code: string) => (code === "OTHER" ? t.countryOther : dn.of(code) ?? code);
  }, [lang, t.countryOther]);

  if (state.status === "success") {
    const needsTest = [...chosen].some((f) => requiresEvaluation.includes(f));
    return (
      <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
        <span className="losange text-3xl text-or" />
        <h2 className="mt-4 font-display text-2xl font-bold text-vert">{t.successTitle}</h2>
        {state.demo && <p className="mx-auto mt-4 max-w-md rounded-lg bg-or/20 p-3 text-sm">{demoText}</p>}
        {needsTest && state.id && (
          <>
            <p className="mt-4">{t.successText}</p>
            <Link href={`/${lang}/evaluation?c=${state.id}`} className="btn-primary mt-6">
              {t.successCta}
            </Link>
            <p className="mt-4 text-sm opacity-75">{t.successLater}</p>
          </>
        )}
      </div>
    );
  }

  const toggle = (f: FormationId, on: boolean) =>
    setChosen((prev) => {
      const next = new Set(prev);
      if (on) next.add(f);
      else next.delete(f);
      return next;
    });

  const zone = zoneFromCountry(pays);
  const box = "rounded-2xl bg-white p-6 shadow-sm";
  const legend = "font-display text-lg font-bold text-vert";
  const check = "h-5 w-5 shrink-0 accent-vert";

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="locale" value={lang} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

      {state.status === "error" && (
        <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-red-800">
          {state.error === "required" ? t.errorRequired : t.errorServer}
        </p>
      )}

      <fieldset className={box}>
        <legend className={legend}>{t.identity}</legend>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-sm font-medium">{t.firstName} *</span>
            <input name="prenom" required autoComplete="given-name" className="input mt-1" />
          </label>
          <label className="block">
            <span className="text-sm font-medium">{t.lastName} *</span>
            <input name="nom" required autoComplete="family-name" className="input mt-1" />
          </label>
          <div className="sm:col-span-2">
            <span className="text-sm font-medium">{t.gender} *</span>
            <div className="mt-2 flex gap-6">
              <label className="flex items-center gap-2"><input type="radio" name="genre" value="F" required className={check} /> {t.genderF}</label>
              <label className="flex items-center gap-2"><input type="radio" name="genre" value="M" className={check} /> {t.genderM}</label>
            </div>
          </div>
          <label className="block">
            <span className="text-sm font-medium">{t.whatsapp} *</span>
            <input name="whatsapp" type="tel" required dir="ltr" autoComplete="tel" placeholder="+221 77 123 45 67" className="input mt-1" />
            <span className="mt-1 block text-xs opacity-70">{t.whatsappHelp}</span>
          </label>
          <label className="block">
            <span className="text-sm font-medium">{t.email}</span>
            <input name="email" type="email" dir="ltr" autoComplete="email" className="input mt-1" />
          </label>
          <label className="block">
            <span className="text-sm font-medium">{t.country} *</span>
            <select name="pays" value={pays} onChange={(e) => setPays(e.target.value)} className="input mt-1">
              {countries.map((c) => (
                <option key={c} value={c}>{countryName(c)}</option>
              ))}
            </select>
            <span className={`mt-2 inline-block rounded-full px-3 py-0.5 text-xs ${zone === "national" ? "bg-vert text-creme" : "bg-or/30"}`}>
              {zone === "national" ? t.zoneNational : t.zoneDiaspora}
            </span>
          </label>
          <label className="block">
            <span className="text-sm font-medium">{t.city}</span>
            <input name="ville" autoComplete="address-level2" className="input mt-1" />
          </label>
        </div>
      </fieldset>

      <fieldset className={box}>
        <legend className={legend}>{t.formationsTitle} *</legend>
        <div className="mt-4 space-y-4">
          {formations.map((f) => (
            <div key={f} className="rounded-xl border border-vert/10 p-4">
              <label className="flex items-start gap-3">
                <input
                  type="checkbox"
                  name="formations"
                  value={f}
                  checked={chosen.has(f)}
                  onChange={(e) => toggle(f, e.target.checked)}
                  className={`${check} mt-0.5`}
                />
                <span>
                  <span className="font-semibold">{f === "trio" ? t.trioWhole : formationsDict.items[f].name}</span>
                  <span className="block text-sm opacity-75">{formationsDict.items[f].short}</span>
                </span>
              </label>
              {f === "trio" && !chosen.has("trio") && (
                <div className="mt-3 ps-8">
                  <p className="text-sm opacity-75">{t.trioOr}</p>
                  <div className="mt-2 space-y-2">
                    {trioModules.map((m) => (
                      <label key={m} className="flex items-center gap-3 text-sm">
                        <input type="checkbox" name="trio_modules" value={m} className="h-4 w-4 accent-vert" />
                        {formationsDict.items.trio.modules[m]}
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-6 md:grid-cols-2">
        <fieldset className={box}>
          <legend className={legend}>{t.levelTitle} *</legend>
          <div className="mt-4 space-y-3">
            {niveaux.map((n) => (
              <label key={n} className="flex items-center gap-3">
                <input type="radio" name="niveau" value={n} required className={check} /> {levels[n]}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className={box}>
          <legend className={legend}>{t.slotsTitle} *</legend>
          <div className="mt-4 space-y-3">
            {creneaux.map((c) => (
              <label key={c} className="flex items-center gap-3">
                <input type="checkbox" name="creneaux" value={c} className={check} /> {slots[c]}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className={box}>
        <label className="block">
          <span className="text-sm font-medium">{t.message}</span>
          <textarea name="message" rows={3} maxLength={1000} className="input mt-1" />
        </label>
        <label className="mt-4 flex items-start gap-3 text-sm">
          <input type="checkbox" name="consent" required className={`${check} mt-0.5`} /> {t.consent}
        </label>
      </div>

      <div className="text-center">
        <button type="submit" disabled={pending} className="btn-primary min-w-64">
          {pending ? t.sending : t.submit}
        </button>
      </div>
    </form>
  );
}
