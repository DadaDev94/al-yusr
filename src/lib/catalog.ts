// Offre de lancement validée par le Comité de pilotage (CR formulaire, oct. 2026).

export const formations = ["trio", "coran_tajwid", "lecture_arabe"] as const;
export type FormationId = (typeof formations)[number];

/** Le Trio peut être pris en bloc ou matière par matière. */
export const trioModules = ["fiqh", "sira", "sciences_coran"] as const;
export type TrioModule = (typeof trioModules)[number];

/** Formations soumises à l'évaluation d'entrée. */
export const requiresEvaluation: FormationId[] = ["coran_tajwid", "lecture_arabe"];

/** Ordre de priorité des créneaux issu du formulaire. */
export const creneaux = ["weekend_soir", "semaine_soir", "weekend_matin", "flexible"] as const;
export type CreneauId = (typeof creneaux)[number];

export const niveaux = ["grand_debutant", "intermediaire", "avance", "ne_sait_pas"] as const;
export type NiveauId = (typeof niveaux)[number];

/** Règle d'ouverture des cohortes. */
export const COHORTE_SEUIL_OUVERTURE = 7;
export const COHORTE_CAPACITE_MAX = 10;

export type ZoneTarifaire = "national" | "diaspora";
export const zoneFromCountry = (countryCode: string): ZoneTarifaire =>
  countryCode.toUpperCase() === "SN" ? "national" : "diaspora";

/**
 * Tarifs mensuels en FCFA par zone.
 * null = montant pas encore arrêté par le Comité de pilotage → affiché « communiqué prochainement ».
 * À terme, ces valeurs sont lues depuis la table `tarifs` (Supabase).
 */
export const tarifs: Record<FormationId | "inscription", Record<ZoneTarifaire, number | null>> = {
  inscription: { national: null, diaspora: null },
  trio: { national: null, diaspora: null },
  coran_tajwid: { national: null, diaspora: null },
  lecture_arabe: { national: null, diaspora: null },
};

export const formatFCFA = (amount: number, locale: string) =>
  new Intl.NumberFormat(locale === "ar" ? "ar-SN" : `${locale}-SN`, {
    style: "currency",
    currency: "XOF",
    maximumFractionDigits: 0,
  }).format(amount);

/** Pays proposés dans le formulaire (Sénégal en tête, puis diaspora la plus fréquente). */
export const countries = ["SN", "FR", "BE", "IT", "ES", "DE", "GB", "US", "CA", "CI", "ML", "GN", "MR", "GM", "MA", "OTHER"] as const;
