"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Ellipsis, Mail, Send } from "lucide-react";

const icones = { mail: Mail, copier: Copy, envoyer: Send };
export type ActionMenu = { label: string; icone: keyof typeof icones } & ({ href: string; externe?: boolean } | { copier: string });

/** Menu « … » pour les actions secondaires d'une ligne (évite de multiplier les boutons visibles). */
export function MenuActions({ actions, label = "Plus d'actions" }: { actions: ActionMenu[]; label?: string }) {
  const [ouvert, setOuvert] = useState(false);
  const [copie, setCopie] = useState<string | null>(null);
  const racine = useRef<HTMLDivElement>(null);
  const bouton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!ouvert) return;
    const clic = (e: MouseEvent) => !racine.current?.contains(e.target as Node) && setOuvert(false);
    const touche = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOuvert(false);
        bouton.current?.focus();
      }
    };
    document.addEventListener("mousedown", clic);
    document.addEventListener("keydown", touche);
    racine.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
    return () => {
      document.removeEventListener("mousedown", clic);
      document.removeEventListener("keydown", touche);
    };
  }, [ouvert]);

  // Flèches haut/bas pour parcourir le menu au clavier.
  const naviguer = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const items = [...(racine.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    items[(i + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length]?.focus();
  };

  if (actions.length === 0) return null;
  const item = "flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-start text-sm text-vert-texte hover:bg-creme focus:bg-creme focus:outline-none";

  return (
    <div ref={racine} className="relative">
      <button
        ref={bouton}
        type="button"
        onClick={() => setOuvert((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={ouvert}
        aria-label={label}
        title={label}
        className="bo-btn-icone"
      >
        <Ellipsis className="h-5 w-5" />
      </button>
      {ouvert && (
        <div role="menu" onKeyDown={naviguer} className="absolute end-0 top-10 z-10 w-60 rounded-lg border border-bord bg-white p-1 shadow-[0_12px_32px_-12px_rgb(21_63_52/0.35)]">
          {actions.map((a) => {
            const Icone = copie && "copier" in a && copie === a.copier ? Check : icones[a.icone];
            return "href" in a ? (
              <a
                key={a.label}
                role="menuitem"
                href={a.href}
                target={a.externe ? "_blank" : undefined}
                rel={a.externe ? "noopener noreferrer" : undefined}
                onClick={() => setOuvert(false)}
                className={item}
              >
                <Icone className="h-4 w-4 text-vert-texte/60" aria-hidden />
                {a.label}
              </a>
            ) : (
              <button
                key={a.label}
                role="menuitem"
                type="button"
                onClick={() => navigator.clipboard?.writeText(a.copier).then(() => setCopie(a.copier))}
                className={item}
              >
                <Icone className="h-4 w-4 text-vert-texte/60" aria-hidden />
                {copie === a.copier ? "Copié" : a.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
