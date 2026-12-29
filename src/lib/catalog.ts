// Offre et tarifs : affiches « Tarifs & inscriptions » Sénégal et International (déc. 2026).

/** Formations, dans l'ordre des affiches. Le Trio regroupe Fiqh + Sīra + Sciences du Coran. */
export const formations = [
  "lecture_coranique",
  "langue_arabe",
  "coran_tajwid",
  "fiqh",
  "sira",
  "sciences_coran",
  "hadith",
  "aqida",
  "soufisme",
  "trio", // offre groupée : toujours après toutes les formations
] as const;
export type FormationId = (typeof formations)[number];

/** Matières comprises dans le Trio (chacune peut aussi être suivie seule). */
export const trioModules = ["fiqh", "sira", "sciences_coran"] as const satisfies readonly FormationId[];
export type TrioModule = (typeof trioModules)[number];

/** Formations soumises à l'évaluation de lecture (enregistrement audio + QCM). */
export const requiresEvaluation: FormationId[] = ["lecture_coranique", "langue_arabe", "coran_tajwid"];

/** Matières avec test de niveau à l'entrée, organisé par l'Institut sur WhatsApp (pas de test en ligne). Le Trio n'en demande pas. */
export const testParInstitut: FormationId[] = ["fiqh", "sira", "sciences_coran", "hadith"];

/** Classe spéciale : admission sur test, organisé par l'Institut. */
export const requiresAdmission: FormationId[] = ["soufisme"];

/** Ordre de priorité des créneaux issu du formulaire. */
export const creneaux = ["weekend_soir", "semaine_soir", "weekend_matin", "flexible"] as const;
export type CreneauId = (typeof creneaux)[number];

export type NiveauId = "grand_debutant" | "intermediaire" | "courant" | "avance" | "ne_sait_pas";

/** Niveau de lecture déclaré (demandé seulement pour les formations avec test de niveau). */
export const niveaux = ["grand_debutant", "intermediaire", "courant", "avance", "ne_sait_pas"] as const;
/** Valeur enregistrée quand aucune formation choisie ne demande le niveau de lecture. */
export const NIVEAU_NON_CONCERNE = "non_concerne";

/** Niveaux de lecture qui relèvent plutôt de Coran & Tajwīd que de la Lecture coranique. */
export const niveauxLecteurs: NiveauId[] = ["courant", "avance"];

/**
 * Capacité maximale d'une cohorte. Pas de minimum : la personne qui crée la cohorte décide quand l'ouvrir,
 * même avec 2 élèves (décision de l'Institut, déc. 2026).
 */
export const COHORTE_CAPACITE_MAX = 10;

export type ZoneTarifaire = "national" | "diaspora";
export const zoneFromCountry = (countryCode: string): ZoneTarifaire =>
  countryCode.toUpperCase() === "SN" ? "national" : "diaspora";

/** Devise par zone : FCFA au Sénégal, euros à l'international. */
export const devises: Record<ZoneTarifaire, "XOF" | "EUR"> = { national: "XOF", diaspora: "EUR" };

export type Tarif = { inscription: number; mensualite: number };

/**
 * Frais d'inscription et mensualité par formation et par zone (montants des affiches).
 * À répercuter dans la table `tarifs` (Supabase) en cas de changement.
 */
export const tarifs: Record<FormationId, Record<ZoneTarifaire, Tarif>> = {
  lecture_coranique: { national: { inscription: 15000, mensualite: 15000 }, diaspora: { inscription: 25, mensualite: 25 } },
  langue_arabe:      { national: { inscription: 20000, mensualite: 20000 }, diaspora: { inscription: 35, mensualite: 35 } },
  coran_tajwid:      { national: { inscription: 15000, mensualite: 20000 }, diaspora: { inscription: 25, mensualite: 35 } },
  fiqh:              { national: { inscription: 15000, mensualite: 15000 }, diaspora: { inscription: 25, mensualite: 25 } },
  sira:              { national: { inscription: 15000, mensualite: 15000 }, diaspora: { inscription: 25, mensualite: 25 } },
  sciences_coran:    { national: { inscription: 20000, mensualite: 20000 }, diaspora: { inscription: 35, mensualite: 35 } },
  hadith:            { national: { inscription: 15000, mensualite: 15000 }, diaspora: { inscription: 25, mensualite: 25 } },
  aqida:             { national: { inscription: 20000, mensualite: 20000 }, diaspora: { inscription: 35, mensualite: 35 } },
  trio:              { national: { inscription: 35000, mensualite: 35000 }, diaspora: { inscription: 55, mensualite: 55 } },
  soufisme:          { national: { inscription: 25000, mensualite: 25000 }, diaspora: { inscription: 40, mensualite: 40 } },
};

/** Montant formaté dans la devise de la zone (chiffres latins, comme sur les affiches). */
export const formatPrix = (amount: number, zone: ZoneTarifaire, locale: string) =>
  new Intl.NumberFormat(`${locale}-SN`, {
    style: "currency",
    currency: devises[zone],
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
    numberingSystem: "latn",
  }).format(amount);

/** Pays proposés dans le formulaire (Sénégal en tête, puis diaspora la plus fréquente). */
export const countries = ["SN", "FR", "BE", "IT", "ES", "DE", "GB", "US", "CA", "CI", "ML", "GN", "MR", "GM", "MA", "OTHER"] as const;
export type CountryCode = (typeof countries)[number];

/** Indicatif téléphonique de chaque pays proposé (« OTHER » : numéro complet saisi avec son indicatif). */
export const indicatifs: Record<Exclude<CountryCode, "OTHER">, string> = {
  SN: "221", FR: "33", BE: "32", IT: "39", ES: "34", DE: "49", GB: "44", US: "1", CA: "1",
  CI: "225", ML: "223", GN: "224", MR: "222", GM: "220", MA: "212",
};

/** Catégorie affichée sur la carte de chaque formation. */
export type CategorieId = "coran" | "langue" | "sciences" | "groupe" | "special";
export const categorie: Record<FormationId, CategorieId> = {
  lecture_coranique: "coran",
  coran_tajwid: "coran",
  langue_arabe: "langue",
  fiqh: "sciences",
  sira: "sciences",
  sciences_coran: "sciences",
  hadith: "sciences",
  aqida: "sciences",
  trio: "groupe",
  soufisme: "special",
};

/** Économie mensuelle du Trio par rapport à ses trois matières suivies séparément. */
export const economieTrio = (zone: ZoneTarifaire) =>
  trioModules.reduce((sum, m) => sum + tarifs[m][zone].mensualite, 0) - tarifs.trio[zone].mensualite;
