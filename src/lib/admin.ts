import { formations, type FormationId } from "@/lib/catalog";

/** Parcours d'un candidat (contrainte `candidatures.statut` en base). */
export const statutsCandidature = ["nouveau", "qualifie", "evalue", "confirme", "paye", "desiste"] as const;
export type StatutCandidature = (typeof statutsCandidature)[number];

export const statutCandidatureLabel: Record<StatutCandidature, string> = {
  nouveau: "Nouveau",
  qualifie: "Contacté",
  evalue: "Évalué",
  confirme: "Confirmé",
  paye: "Payé",
  desiste: "Désisté",
};

/** Cycle de vie d'une cohorte (contrainte `cohortes.statut` en base). */
export const statutsCohorte = ["en_constitution", "ouverte", "complete", "terminee", "annulee"] as const;
export type StatutCohorte = (typeof statutsCohorte)[number];

export const statutCohorteLabel: Record<StatutCohorte, string> = {
  en_constitution: "En constitution",
  ouverte: "Ouverte",
  complete: "Complète",
  terminee: "Terminée",
  annulee: "Annulée",
};

/** Une cohorte porte sur une seule matière : le Trio se répartit en Fiqh, Sīra et Sciences du Coran. */
export const formationsCohorte = formations.filter((f) => f !== "trio") as Exclude<FormationId, "trio">[];

/** Niveaux d'une cohorte (sans « ne sait pas », contrainte `cohortes.niveau`). */
export const niveauxCohorte = ["grand_debutant", "intermediaire", "avance"] as const;

export const niveauCohorteLabel: Record<(typeof niveauxCohorte)[number], string> = {
  grand_debutant: "Grand débutant",
  intermediaire: "Intermédiaire",
  avance: "Avancé",
};

/** Résultat renvoyé par les actions du back-office au formulaire qui les appelle. */
/** secret : mot de passe ou lien à afficher bien en vue (une seule fois) ; partage : lien WhatsApp pour l'envoyer. */
export type ActionResult = { ok: boolean; message: string; secret?: string; partage?: string } | null;

/** Longueur minimale des mots de passe choisis par les membres. */
export const MDP_MIN = 10;
