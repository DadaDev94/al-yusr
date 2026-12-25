"use client";

import Link from "next/link";
import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import {
  countries,
  creneaux,
  formatPrix,
  formations,
  indicatifs,
  NIVEAU_NON_CONCERNE,
  niveaux,
  niveauxLecteurs,
  requiresEvaluation,
  tarifs,
  testParInstitut,
  trioModules,
  zoneFromCountry,
  type CountryCode,
  type CreneauId,
  type FormationId,
  type NiveauId,
} from "@/lib/catalog";
import { SelectDrapeau } from "@/components/SelectDrapeau";
import { IconWhatsApp } from "@/components/icons";
import { CLE_CANDIDATURE } from "@/lib/evaluation";
import { SITE_URL } from "@/lib/site";
import { whatsappLink } from "@/lib/whatsapp";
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

type Etape = 1 | 2 | 3;
const estDansTrio = (f: FormationId) => (trioModules as readonly string[]).includes(f);

export function InscriptionForm({ lang, t, formationsDict, slots, levels, demoText, preselected }: Props) {
  const [state, action, pending] = useActionState<InscriptionState, FormData>(submitInscription, { status: "idle" });
  const [etape, setEtape] = useState<Etape>(1);
  const [erreurEtape, setErreurEtape] = useState<string | null>(null);
  const [pays, setPays] = useState<CountryCode>("SN");
  // Indicatif WhatsApp : suit le pays de résidence tant que la personne ne l'a pas changé elle-même.
  const [indicatif, setIndicatif] = useState<CountryCode>("SN");
  const [indicatifChoisi, setIndicatifChoisi] = useState(false);
  const [numero, setNumero] = useState("");
  const [chosen, setChosen] = useState<Set<FormationId>>(
    () => new Set((formations as readonly string[]).includes(preselected ?? "") ? [preselected as FormationId] : []),
  );
  const [niveau, setNiveau] = useState<NiveauId | null>(null);
  const [plages, setPlages] = useState<Set<CreneauId>>(() => new Set());
  const titreRef = useRef<HTMLHeadingElement>(null);
  const premierRendu = useRef(true);

  const countryName = useMemo(() => {
    const dn = new Intl.DisplayNames([lang], { type: "region" });
    return (code: string) => (code === "OTHER" ? t.countryOther : dn.of(code) ?? code);
  }, [lang, t.countryOther]);

  // À chaque changement d'étape : le titre de l'étape reçoit le focus (lecteurs d'écran, clavier) et reste visible.
  useEffect(() => {
    if (premierRendu.current) {
      premierRendu.current = false;
      return;
    }
    titreRef.current?.focus();
    titreRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [etape]);

  // Pré-inscription gardée sur l'appareil : le menu « Test de niveau » la retrouve plus tard.
  const idCandidature = state.status === "success" && !state.demo ? state.id : "";
  useEffect(() => {
    if (!idCandidature) return;
    try {
      localStorage.setItem(CLE_CANDIDATURE, idCandidature);
    } catch {}
  }, [idCandidature]);

  const zone = zoneFromCountry(pays);
  const optionsPays = countries.map((c) => ({ code: c, label: countryName(c) }));
  const optionsIndicatif = countries.map((c) => ({
    code: c,
    label: c === "OTHER" ? t.otherDial : countryName(c),
    detail: c === "OTHER" ? "+…" : `+${indicatifs[c]}`,
  }));
  const changerPays = (c: CountryCode) => {
    setPays(c);
    if (!indicatifChoisi) setIndicatif(c);
  };
  // Numéro complet envoyé au serveur : « +221 771234567 ». Un numéro déjà saisi avec « + » ou « 00 » est gardé tel quel.
  const brut = numero.trim();
  const whatsappComplet =
    !brut || /^(\+|00)/.test(brut) || indicatif === "OTHER"
      ? brut
      : `+${indicatifs[indicatif]} ${indicatif === "IT" ? brut : brut.replace(/^0+/, "")}`;
  const prix = (n: number) => formatPrix(n, zone, lang);
  const niveauDemande = [...chosen].some((f) => requiresEvaluation.includes(f));
  const testInstitut = [...chosen].some((f) => testParInstitut.includes(f));
  const conseilTajwid = chosen.has("lecture_coranique") && !chosen.has("coran_tajwid") && niveau !== null && niveauxLecteurs.includes(niveau);
  const choisis = formations.filter((f) => chosen.has(f));
  const totalInscription = choisis.reduce((s, f) => s + tarifs[f][zone].inscription, 0);
  const totalMensualite = choisis.reduce((s, f) => s + tarifs[f][zone].mensualite, 0);

  if (state.status === "success") {
    const lienTest = `${SITE_URL}/${lang}/evaluation?c=${state.id}`;
    // Message envoyé par l'élève à l'Institut : l'équipe est prévenue et l'élève garde le lien du test dans WhatsApp.
    const messageWa = [
      t.waIntro,
      "",
      `${t.waName} : ${state.nom}`,
      `${t.waFormations} : ${choisis.map((f) => formationsDict.items[f].name).join(", ")}`,
      ...(niveauDemande && state.id ? [`${t.waTest} : ${lienTest}`] : []),
    ].join("\n");
    const lienWa = state.id ? whatsappLink(messageWa) : null;
    return (
      <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
        <span className="losange text-3xl text-or" />
        <h2 className="mt-4 font-display text-2xl font-bold text-vert">{t.successTitle}</h2>
        {state.demo && <p className="mx-auto mt-4 max-w-md rounded-lg bg-or/20 p-3 text-sm">{demoText}</p>}
        <p className="mx-auto mt-4 max-w-md">{lienWa ? t.successContact : t.successContactSansWa}</p>
        {lienWa && (
          <a href={lienWa} target="_blank" rel="noopener noreferrer" className="btn-primary mt-6">
            <IconWhatsApp className="h-5 w-5" />
            {t.waButton}
          </a>
        )}
        {testInstitut && <p className="mx-auto mt-4 max-w-md">{t.successTestInstitut}</p>}
        {niveauDemande && state.id && (
          <>
            <p className="mt-4">{t.successText}</p>
            <Link href={`/${lang}/evaluation?c=${state.id}`} className={`${lienWa ? "btn-gold" : "btn-primary"} mt-6`}>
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
      // Le Trio contient déjà Fiqh, Sīra et Sciences du Coran : pas de double inscription.
      if (f === "trio" && on) trioModules.forEach((m) => next.delete(m));
      return next;
    });

  const passerA = (cible: Etape) => {
    if (cible > etape) {
      if (etape === 1 && (chosen.size === 0 || (niveauDemande && !niveau))) return setErreurEtape(t.errorStep1);
      if (etape === 2 && plages.size === 0) return setErreurEtape(t.errorStep2);
    }
    setErreurEtape(null);
    setEtape(cible);
  };

  const box = "rounded-2xl bg-white p-6 shadow-sm";
  // Légende flottante : elle reste à l'intérieur de la carte au lieu de chevaucher son bord.
  const legend = "float-start mb-4 w-full font-display text-lg font-bold text-vert";
  const check = "h-5 w-5 shrink-0 accent-vert";
  const bouton2 = "inline-flex items-center justify-center rounded-full border border-vert/25 px-6 py-3 font-semibold text-vert transition hover:bg-vert/5";

  return (
    <form action={action} className="space-y-6" noValidate={etape !== 3}>
      <input type="hidden" name="locale" value={lang} />
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <input type="hidden" name="pays" value={pays} />
      <input type="hidden" name="niveau" value={niveauDemande ? (niveau ?? "") : NIVEAU_NON_CONCERNE} />

      {/* Progression */}
      <nav aria-label={t.stepOf.replace("{n}", String(etape))}>
        <ol className="grid grid-cols-3 gap-2">
          {t.stepLabels.map((label, i) => {
            const n = (i + 1) as Etape;
            return (
              <li key={label} aria-current={n === etape ? "step" : undefined}>
                <span className={`block h-1.5 rounded-full ${n <= etape ? "bg-vert" : "bg-creme-fonce"}`} />
                <span className={`mt-2 flex items-center gap-1.5 text-xs font-semibold sm:text-sm ${n === etape ? "text-vert" : "text-vert-texte/60"}`}>
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[0.7rem] ${
                      n <= etape ? "bg-vert text-creme" : "bg-creme-fonce text-vert"
                    }`}
                  >
                    {n < etape ? "✓" : n}
                  </span>
                  {label}
                </span>
              </li>
            );
          })}
        </ol>
      </nav>

      <h2 ref={titreRef} tabIndex={-1} className="scroll-mt-28 font-display text-2xl font-bold text-vert outline-none">
        <span className="block text-xs font-semibold tracking-widest text-or-texte uppercase">{t.stepOf.replace("{n}", String(etape))}</span>
        {t.stepLabels[etape - 1]}
      </h2>

      {state.status === "error" && (
        <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-red-800">
          {state.error === "required" ? t.errorRequired : t.errorServer}
        </p>
      )}

      {/* Étape 1 : cours */}
      <div hidden={etape !== 1} className="space-y-6">
        <div className={box}>
          <p aria-hidden="true" className="text-sm font-medium">
            {t.country} *
          </p>
          <SelectDrapeau options={optionsPays} value={pays} onChange={changerPays} label={t.country} className="mt-1" />
          <p className="mt-2 flex flex-wrap items-center gap-2 text-xs opacity-80">
            <span className={`rounded-full px-3 py-0.5 ${zone === "national" ? "bg-vert text-creme" : "bg-or/30"}`}>
              {zone === "national" ? t.zoneNational : t.zoneDiaspora}
            </span>
            {t.countryHelp}
          </p>
        </div>

        <fieldset className={box}>
          <legend className={legend}>{t.formationsTitle} *</legend>
          <div className="clear-both space-y-3">
            {formations.map((f) => {
              const inclus = chosen.has("trio") && estDansTrio(f);
              return (
                <label
                  key={f}
                  className={`flex items-start gap-3 rounded-xl border p-4 ${
                    chosen.has(f) ? "border-vert bg-vert-clair/40" : "border-vert/10"
                  } ${inclus ? "opacity-55" : "cursor-pointer"}`}
                >
                  <input
                    type="checkbox"
                    name="formations"
                    value={f}
                    checked={chosen.has(f)}
                    disabled={inclus}
                    onChange={(e) => toggle(f, e.target.checked)}
                    className={`${check} mt-0.5`}
                  />
                  <span>
                    <span className="font-semibold">{formationsDict.items[f].name}</span>
                    {formationsDict.items[f].note && <span className="text-sm opacity-75"> · {formationsDict.items[f].note}</span>}
                    {inclus && <span className="ms-2 rounded-full bg-vert px-2 py-0.5 text-xs font-semibold text-creme">{t.trioIncluded}</span>}
                    <span className="block text-sm opacity-75">{formationsDict.items[f].short}</span>
                    <span className="mt-1 block text-sm font-medium text-or-texte">
                      <span className="block">{t.feeRegistration.replace("{i}", prix(tarifs[f][zone].inscription))}</span>
                      <span className="block">{t.feeMonthly.replace("{m}", prix(tarifs[f][zone].mensualite))}</span>
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {niveauDemande && (
          <fieldset className={box}>
            <legend className={legend}>{t.levelTitle} *</legend>
            <p className="clear-both -mt-2 mb-4 text-sm opacity-75">{t.levelHelp}</p>
            <div className="space-y-3">
              {niveaux.map((n) => (
                <label key={n} className="flex items-center gap-3">
                  <input type="radio" name="niveau_choix" value={n} checked={niveau === n} onChange={() => setNiveau(n)} className={check} />
                  {levels[n]}
                </label>
              ))}
            </div>
            {conseilTajwid && (
              <div role="status" className="mt-4 rounded-xl border border-or bg-or-clair p-4 text-sm">
                <p>{t.lectureHint}</p>
                <button
                  type="button"
                  onClick={() =>
                    setChosen((prev) => {
                      const next = new Set(prev);
                      next.delete("lecture_coranique");
                      next.add("coran_tajwid");
                      return next;
                    })
                  }
                  className="mt-3 rounded-full bg-vert px-4 py-1.5 text-xs font-semibold text-creme hover:bg-vert-texte"
                >
                  {t.lectureSwitch}
                </button>
              </div>
            )}
          </fieldset>
        )}
      </div>

      {/* Étape 2 : disponibilités */}
      <fieldset hidden={etape !== 2} className={box}>
        <legend className={legend}>{t.slotsTitle} *</legend>
        <div className="clear-both space-y-3">
          {creneaux.map((c) => (
            <label key={c} className="flex items-center gap-3">
              <input
                type="checkbox"
                name="creneaux"
                value={c}
                checked={plages.has(c)}
                onChange={(e) =>
                  setPlages((prev) => {
                    const next = new Set(prev);
                    if (e.target.checked) next.add(c);
                    else next.delete(c);
                    return next;
                  })
                }
                className={check}
              />
              {slots[c]}
            </label>
          ))}
        </div>
        <p className="mt-4 text-sm opacity-75">{t.slotsTimezone}</p>
      </fieldset>

      {/* Étape 3 : coordonnées et récapitulatif */}
      <div hidden={etape !== 3} className="space-y-6">
        <fieldset className={box}>
          <legend className={legend}>{t.identity}</legend>
          <div className="clear-both grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-sm font-medium">{t.firstName} *</span>
              <input name="prenom" required={etape === 3} autoComplete="given-name" className="input mt-1" />
            </label>
            <label className="block">
              <span className="text-sm font-medium">{t.lastName} *</span>
              <input name="nom" required={etape === 3} autoComplete="family-name" className="input mt-1" />
            </label>
            <div className="sm:col-span-2">
              <span className="text-sm font-medium">{t.gender} *</span>
              <div className="mt-2 flex gap-6">
                <label className="flex items-center gap-2">
                  <input type="radio" name="genre" value="F" required={etape === 3} className={check} /> {t.genderF}
                </label>
                <label className="flex items-center gap-2">
                  <input type="radio" name="genre" value="M" className={check} /> {t.genderM}
                </label>
              </div>
            </div>
            <div>
              <label htmlFor="whatsapp-numero" className="text-sm font-medium">
                {t.whatsapp} *
              </label>
              <div dir="ltr" className="mt-1 flex gap-2">
                <SelectDrapeau
                  options={optionsIndicatif}
                  value={indicatif}
                  onChange={(c) => {
                    setIndicatif(c);
                    setIndicatifChoisi(true);
                  }}
                  label={t.dialCode}
                  compact
                  className="w-32 shrink-0"
                />
                <input
                  id="whatsapp-numero"
                  type="tel"
                  required={etape === 3}
                  autoComplete="tel-national"
                  inputMode="tel"
                  value={numero}
                  onChange={(e) => setNumero(e.target.value)}
                  placeholder={indicatif === "SN" ? "77 123 45 67" : indicatif === "OTHER" ? "+…" : t.phonePlaceholder}
                  className="input min-w-0 flex-1"
                />
              </div>
              <input type="hidden" name="whatsapp" value={whatsappComplet} />
              <span className="mt-1 block text-xs opacity-70">{t.whatsappHelp}</span>
            </div>
            <label className="block">
              <span className="text-sm font-medium">{t.email}</span>
              <input name="email" type="email" dir="ltr" autoComplete="email" className="input mt-1" />
            </label>
            <label className="block sm:col-span-2">
              <span className="text-sm font-medium">{t.city}</span>
              <input name="ville" autoComplete="address-level2" className="input mt-1" />
            </label>
            <label className="block sm:col-span-2">
              <span className="text-sm font-medium">{t.message}</span>
              <textarea name="message" rows={3} maxLength={1000} className="input mt-1" />
            </label>
          </div>
        </fieldset>

        {/* Récapitulatif des montants */}
        <section aria-labelledby="recap-titre" className={box}>
          <h3 id="recap-titre" className="font-display text-lg font-bold text-vert">
            {t.recapTitle}
          </h3>
          <table className="mt-4 w-full text-sm">
            <thead>
              <tr className="text-xs text-vert-texte/70">
                <td />
                <th scope="col" className="pb-2 text-end font-medium">{t.recapRegistration}</th>
                <th scope="col" className="pb-2 text-end font-medium">{t.recapMonthly}</th>
              </tr>
            </thead>
            <tbody>
              {choisis.map((f) => (
                <tr key={f} className="border-t border-vert/10">
                  <th scope="row" className="py-2 text-start font-medium">{formationsDict.items[f].name}</th>
                  <td className="py-2 text-end whitespace-nowrap"><span dir="ltr">{prix(tarifs[f][zone].inscription)}</span></td>
                  <td className="py-2 text-end whitespace-nowrap"><span dir="ltr">{prix(tarifs[f][zone].mensualite)}</span></td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-vert/20 font-semibold text-vert">
                <th scope="row" className="pt-2 text-start">{t.recapTotal}</th>
                <td className="pt-2 text-end whitespace-nowrap"><span dir="ltr">{prix(totalInscription)}</span></td>
                <td className="pt-2 text-end whitespace-nowrap"><span dir="ltr">{prix(totalMensualite)}</span></td>
              </tr>
            </tfoot>
          </table>
          <p className="mt-4 flex flex-wrap items-baseline justify-between gap-2 rounded-xl bg-creme px-4 py-3">
            <span className="text-sm">{t.recapFirst}</span>
            <span dir="ltr" className="font-display text-lg font-bold text-vert">{prix(totalInscription + totalMensualite)}</span>
          </p>
          <p className="mt-3 text-sm opacity-80">{t.recapNothingNow}</p>
        </section>

        <div className={box}>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" name="consent" required={etape === 3} className={`${check} mt-0.5`} />
            <span>
              {t.consent}{" "}
              <Link href={`/${lang}/confidentialite`} target="_blank" className="font-semibold text-vert underline underline-offset-4">
                {t.privacyLink}
              </Link>
            </span>
          </label>
        </div>
      </div>

      {erreurEtape && (
        <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">
          {erreurEtape}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        {etape > 1 ? (
          <button type="button" onClick={() => passerA((etape - 1) as Etape)} className={bouton2}>
            {t.back}
          </button>
        ) : (
          <span />
        )}
        {etape < 3 ? (
          <button type="button" onClick={() => passerA((etape + 1) as Etape)} className="btn-primary min-w-40">
            {t.next}
          </button>
        ) : (
          <button type="submit" disabled={pending} className="btn-primary min-w-56">
            {pending ? t.sending : t.submit}
          </button>
        )}
      </div>
    </form>
  );
}
