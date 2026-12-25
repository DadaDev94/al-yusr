import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import {
  statutCandidatureLabel,
  statutCohorteLabel,
  type StatutCandidature,
  type StatutCohorte,
} from "@/lib/admin";

/** En-tête de page : titre, courte explication et action principale éventuelle. */
export function EnTetePage({ titre, description, actions, avant }: { titre: string; description?: ReactNode; actions?: ReactNode; avant?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between lg:mb-8">
      <div className="min-w-0">
        {avant}
        <h1 className="font-display text-2xl font-bold text-vert sm:text-[1.75rem]">{titre}</h1>
        {description && <div className="mt-1.5 max-w-3xl text-sm leading-relaxed text-vert-texte/75">{description}</div>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/** Titre de section, avec un compteur ou une action à droite si besoin. */
export function TitreSection({ titre, description, icone: Icone, droite }: { titre: string; description?: ReactNode; icone?: LucideIcon; droite?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-vert">
          {Icone && <Icone className="h-[18px] w-[18px] text-or-fonce" aria-hidden />}
          {titre}
        </h2>
        {description && <p className="mt-1 text-sm text-vert-texte/70">{description}</p>}
      </div>
      {droite}
    </div>
  );
}

/** Couleurs des statuts candidat : du neutre (nouveau) au vert plein (payé). */
const couleurCandidat: Record<StatutCandidature, string> = {
  nouveau: "bg-[#eef0ee] text-[#44524c]",
  qualifie: "bg-[#e6edf2] text-[#2f526a]",
  evalue: "bg-or-clair text-or-texte",
  confirme: "bg-vert-clair text-vert",
  paye: "bg-vert text-creme",
  desiste: "bg-[#f7e4e1] text-[#8c2f25]",
};

const couleurCohorte: Record<StatutCohorte, string> = {
  en_constitution: "bg-or-clair text-or-texte",
  ouverte: "bg-vert-clair text-vert",
  complete: "bg-vert text-creme",
  terminee: "bg-[#eef0ee] text-[#44524c]",
  annulee: "bg-[#f7e4e1] text-[#8c2f25]",
};

export function BadgeStatut({ statut }: { statut: StatutCandidature }) {
  return (
    <span className={`bo-badge ${couleurCandidat[statut]}`}>
      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {statutCandidatureLabel[statut]}
    </span>
  );
}

export function BadgeCohorte({ statut }: { statut: StatutCohorte }) {
  return <span className={`bo-badge ${couleurCohorte[statut]}`}>{statutCohorteLabel[statut]}</span>;
}

/** État vide sobre : une icône, une phrase, une action éventuelle. */
export function EtatVide({ icone: Icone, titre, texte, action }: { icone: LucideIcon; titre: string; texte?: ReactNode; action?: ReactNode }) {
  return (
    <div className="bo-carte flex flex-col items-center px-6 py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-creme">
        <Icone className="h-6 w-6 text-or-fonce" aria-hidden />
      </span>
      <p className="mt-4 font-semibold text-vert">{titre}</p>
      {texte && <p className="mt-1 max-w-md text-sm text-vert-texte/70">{texte}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** Squelettes affichés pendant le chargement des données. */
export function SqueletteEnTete() {
  return (
    <div className="mb-8 space-y-3" aria-hidden>
      <div className="bo-skel h-8 w-72 max-w-full" />
      <div className="bo-skel h-4 w-[32rem] max-w-full" />
    </div>
  );
}

export function SqueletteCartes({ n = 4, hauteur = "h-28" }: { n?: number; hauteur?: string }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-hidden>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className={`bo-carte p-5 ${hauteur}`}>
          <div className="bo-skel h-9 w-9" />
          <div className="bo-skel mt-4 h-3 w-24" />
        </div>
      ))}
    </div>
  );
}

export function SqueletteListe({ n = 4 }: { n?: number }) {
  return (
    <div className="space-y-3" aria-hidden>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="bo-carte flex gap-4 p-5">
          <div className="bo-skel h-10 w-10 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="bo-skel h-4 w-48" />
            <div className="bo-skel h-3 w-72 max-w-full" />
            <div className="bo-skel h-3 w-40" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Squelette d'une page complète (en-tête + cartes + liste). */
export function SquelettePage({ cartes = true }: { cartes?: boolean }) {
  return (
    <div role="status" aria-label="Chargement…">
      <SqueletteEnTete />
      {cartes && <SqueletteCartes />}
      <div className="mt-8">
        <SqueletteListe n={3} />
      </div>
    </div>
  );
}
