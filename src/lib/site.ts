/** Adresse publique officielle du site. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://institut-alyusr.com").replace(/\/$/, "");

/**
 * Photo du hero de l'accueil (optionnelle). Déposer une photo de l'Institut dans public/images/
 * puis indiquer son chemin ici, par ex. "/images/hero.jpg" (format portrait conseillé, ≈ 900 × 1100 px).
 * Tant que la valeur est null, l'arche présente le logo officiel.
 */
export const HERO_PHOTO: string | null = null;
