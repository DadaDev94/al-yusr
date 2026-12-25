import { creneaux, formations, niveaux, NIVEAU_NON_CONCERNE } from "@/lib/catalog";
import { formationsCohorte, statutsCandidature } from "@/lib/admin";
import { concerne, statutsActifs, type Candidature } from "./donnees";

// Filtres, tri et pagination de la liste des candidats : lus dans l'adresse (?statut=…&page=2),
// partagés par la page Candidats, l'export Excel et les liens du tableau de bord.

/** Groupes de statuts en plus des statuts eux-mêmes. */
export const groupesStatut = { actifs: "Tous sauf désistés", confirmes: "Confirmés et payés" } as const;
export const niveauxFiltre = [...niveaux, NIVEAU_NON_CONCERNE] as const;
export const tris = ["date", "nom", "statut"] as const;
export const PAR_PAGE = 25;

export type Filtres = {
  q?: string;
  statut?: string; // un statut, « actifs » ou « confirmes »
  formation?: string; // formation choisie telle quelle à la pré-inscription
  matiere?: string; // matière d'une cohorte : le Trio compte pour Fiqh, Sīra et Sciences du Coran (liens du tableau de bord)
  creneau?: string;
  niveau?: string;
  du?: string;
  au?: string;
  tri: (typeof tris)[number];
  ordre: "asc" | "desc";
  page: number;
};

type Source = Record<string, string | string[] | undefined> | URLSearchParams;
const lire = (sp: Source, k: string) => {
  const v = sp instanceof URLSearchParams ? sp.get(k) : sp[k];
  return typeof v === "string" && v.trim() ? v.trim() : undefined;
};
const parmi = (v: string | undefined, liste: readonly string[]) => (v && liste.includes(v) ? v : undefined);
const date = (v: string | undefined) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);

export function lireFiltres(sp: Source): Filtres {
  const tri = parmi(lire(sp, "tri"), tris) as Filtres["tri"] | undefined;
  return {
    q: lire(sp, "q")?.slice(0, 100),
    statut: parmi(lire(sp, "statut"), [...statutsCandidature, ...Object.keys(groupesStatut)]),
    formation: parmi(lire(sp, "formation"), formations),
    matiere: parmi(lire(sp, "matiere"), formationsCohorte),
    creneau: parmi(lire(sp, "creneau"), creneaux),
    niveau: parmi(lire(sp, "niveau"), niveauxFiltre),
    du: date(lire(sp, "du")),
    au: date(lire(sp, "au")),
    tri: tri ?? "date",
    ordre: lire(sp, "ordre") === "asc" ? "asc" : lire(sp, "ordre") === "desc" ? "desc" : tri === "nom" ? "asc" : "desc",
    page: Math.max(1, Math.floor(Number(lire(sp, "page")) || 1)),
  };
}

/** Le candidat correspond-il au statut demandé (statut précis ou groupe) ? */
export function statutCorrespond(r: Candidature, statut?: string): boolean {
  if (!statut) return true;
  if (statut === "actifs") return statutsActifs.includes(r.statut);
  if (statut === "confirmes") return r.statut === "confirme" || r.statut === "paye";
  return r.statut === statut;
}

/** Période d'inscription (dates incluses, jour calendaire de la pré-inscription). */
export const dansPeriode = (r: Candidature, du?: string, au?: string) => {
  const jour = r.created_at.slice(0, 10);
  return (!du || jour >= du) && (!au || jour <= au);
};

export function appliquerFiltres(rows: Candidature[], f: Filtres): Candidature[] {
  const q = f.q?.toLowerCase();
  const res = rows.filter(
    (r) =>
      statutCorrespond(r, f.statut) &&
      (!f.formation || r.formations.includes(f.formation)) &&
      (!f.matiere || concerne(r, f.matiere)) &&
      (!f.creneau || r.creneaux.includes(f.creneau)) &&
      (!f.niveau || r.niveau_declare === f.niveau) &&
      dansPeriode(r, f.du, f.au) &&
      (!q || `${r.prenom} ${r.nom} ${r.whatsapp}`.toLowerCase().includes(q)),
  );
  const sens = f.ordre === "asc" ? 1 : -1;
  const cmp = {
    date: (a: Candidature, b: Candidature) => a.created_at.localeCompare(b.created_at),
    nom: (a: Candidature, b: Candidature) => `${a.nom} ${a.prenom}`.localeCompare(`${b.nom} ${b.prenom}`, "fr", { sensitivity: "base" }),
    statut: (a: Candidature, b: Candidature) => statutsCandidature.indexOf(a.statut) - statutsCandidature.indexOf(b.statut),
  }[f.tri];
  return res.toSorted((a, b) => sens * cmp(a, b) || b.created_at.localeCompare(a.created_at));
}

/** Adresse avec les filtres en cours, en changeant certaines valeurs (undefined = retirer). */
export function versRequete(f: Filtres, changements: Partial<Record<keyof Filtres, string | number | undefined>> = {}): string {
  const p = new URLSearchParams();
  const tout = { ...f, ...changements } as Record<string, string | number | undefined>;
  for (const k of ["q", "statut", "formation", "matiere", "creneau", "niveau", "du", "au"]) if (tout[k]) p.set(k, String(tout[k]));
  if (tout.tri && tout.tri !== "date") p.set("tri", String(tout.tri));
  if (tout.tri && tout.ordre && tout.ordre !== (tout.tri === "nom" ? "asc" : "desc")) p.set("ordre", String(tout.ordre));
  if (tout.page && Number(tout.page) > 1) p.set("page", String(tout.page));
  const s = p.toString();
  return s ? `?${s}` : "";
}

export const filtresActifs = (f: Filtres) => !!(f.q || f.statut || f.formation || f.matiere || f.creneau || f.niveau || f.du || f.au);
