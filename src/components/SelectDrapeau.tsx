"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { BE, CA, CI, DE, ES, FR, GB, GM, GN, IT, MA, ML, MR, SN, US } from "country-flag-icons/react/3x2";
import type { CountryCode } from "@/lib/catalog";

// Drapeaux en SVG : les émojis de drapeaux ne s'affichent pas sous Windows.
const DRAPEAUX = { BE, CA, CI, DE, ES, FR, GB, GM, GN, IT, MA, ML, MR, SN, US };

export function Drapeau({ code, className = "" }: { code: CountryCode; className?: string }) {
  const D = code === "OTHER" ? null : DRAPEAUX[code];
  const base = `inline-block h-4 w-6 shrink-0 overflow-hidden rounded-[3px] shadow-[0_0_0_1px_rgb(0_0_0/0.12)] ${className}`;
  if (!D) {
    return (
      <span aria-hidden="true" className={`${base} flex items-center justify-center bg-vert-clair text-[0.65rem] text-vert`}>
        ●
      </span>
    );
  }
  return <D aria-hidden="true" className={base} />;
}

export type OptionDrapeau = { code: CountryCode; label: string; detail?: string };

type Props = {
  options: OptionDrapeau[];
  value: CountryCode;
  onChange: (code: CountryCode) => void;
  /** Nom accessible du champ (ex. « Pays de résidence »). */
  label: string;
  /** Affichage réduit dans le bouton : drapeau + détail (ex. « +221 ») au lieu du nom. */
  compact?: boolean;
  className?: string;
};

/**
 * Liste déroulante avec drapeaux (un <select> natif ne peut pas afficher d'images).
 * Accessible : bouton + listbox ARIA, flèches, Début/Fin, Entrée, Échap et saisie des premières lettres.
 */
export function SelectDrapeau({ options, value, onChange, label, compact = false, className = "" }: Props) {
  const id = useId();
  const [ouvert, setOuvert] = useState(false);
  const [actif, setActif] = useState(() => Math.max(0, options.findIndex((o) => o.code === value)));
  const racine = useRef<HTMLDivElement>(null);
  const bouton = useRef<HTMLButtonElement>(null);
  const liste = useRef<HTMLUListElement>(null);
  const saisie = useRef({ texte: "", minuteur: 0 as unknown as ReturnType<typeof setTimeout> });
  const choisi = options.find((o) => o.code === value) ?? options[0];

  // Ferme la liste au clic à l'extérieur.
  useEffect(() => {
    if (!ouvert) return;
    const clic = (e: PointerEvent) => !racine.current?.contains(e.target as Node) && setOuvert(false);
    document.addEventListener("pointerdown", clic);
    return () => document.removeEventListener("pointerdown", clic);
  }, [ouvert]);

  // Garde l'option active visible pendant la navigation au clavier.
  useEffect(() => {
    if (ouvert) liste.current?.querySelector<HTMLElement>(`[data-index="${actif}"]`)?.scrollIntoView({ block: "nearest" });
  }, [ouvert, actif]);

  const ouvrir = () => {
    setActif(Math.max(0, options.findIndex((o) => o.code === value)));
    setOuvert(true);
    requestAnimationFrame(() => liste.current?.focus());
  };
  const choisir = (i: number) => {
    onChange(options[i].code);
    setOuvert(false);
    bouton.current?.focus();
  };

  const clavier = (e: KeyboardEvent) => {
    const n = options.length;
    const touches: Record<string, () => void> = {
      ArrowDown: () => setActif((i) => Math.min(n - 1, i + 1)),
      ArrowUp: () => setActif((i) => Math.max(0, i - 1)),
      Home: () => setActif(0),
      End: () => setActif(n - 1),
      Enter: () => choisir(actif),
      " ": () => choisir(actif),
      Escape: () => {
        setOuvert(false);
        bouton.current?.focus();
      },
      Tab: () => setOuvert(false),
    };
    if (touches[e.key]) {
      if (e.key !== "Tab") e.preventDefault();
      touches[e.key]();
      return;
    }
    // Saisie des premières lettres : « se » → Sénégal.
    if (e.key.length === 1 && /\p{L}/u.test(e.key)) {
      const s = saisie.current;
      clearTimeout(s.minuteur);
      s.texte += e.key.toLowerCase();
      s.minuteur = setTimeout(() => (s.texte = ""), 700);
      const sansAccent = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
      const i = options.findIndex((o) => sansAccent(o.label).startsWith(sansAccent(s.texte)));
      if (i >= 0) setActif(i);
    }
  };

  return (
    <div ref={racine} className={`relative ${className}`}>
      <button
        ref={bouton}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={ouvert}
        aria-controls={`${id}-liste`}
        aria-label={`${label} : ${choisi.label}${choisi.detail ? ` (${choisi.detail})` : ""}`}
        onClick={() => (ouvert ? setOuvert(false) : ouvrir())}
        onKeyDown={(e) => {
          if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
            e.preventDefault();
            ouvrir();
          }
        }}
        className="input flex items-center gap-2 text-start"
      >
        <Drapeau code={choisi.code} />
        <span dir={compact ? "ltr" : undefined} className="min-w-0 flex-1 truncate">
          {compact ? choisi.detail ?? choisi.label : choisi.label}
        </span>
        <svg viewBox="0 0 20 20" aria-hidden="true" className={`h-4 w-4 shrink-0 text-vert/60 transition ${ouvert ? "rotate-180" : ""}`}>
          <path d="M5 7.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {ouvert && (
        <ul
          ref={liste}
          id={`${id}-liste`}
          role="listbox"
          tabIndex={-1}
          aria-label={label}
          aria-activedescendant={`${id}-${actif}`}
          onKeyDown={clavier}
          className={`absolute z-30 mt-1 max-h-72 overflow-auto rounded-xl border border-vert/15 bg-white py-1 shadow-xl outline-none ${
            compact ? "w-72 max-w-[85vw]" : "w-full"
          }`}
        >
          {options.map((o, i) => (
            <li
              key={o.code}
              id={`${id}-${i}`}
              data-index={i}
              role="option"
              aria-selected={o.code === value}
              onPointerMove={() => setActif(i)}
              onClick={() => choisir(i)}
              className={`flex cursor-pointer items-center gap-3 px-3 py-2 text-sm ${i === actif ? "bg-vert-clair" : ""} ${
                o.code === value ? "font-semibold text-vert" : ""
              }`}
            >
              <Drapeau code={o.code} />
              <span className="flex-1">{o.label}</span>
              {o.detail && (
                <span dir="ltr" className="text-vert-texte/60">
                  {o.detail}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
