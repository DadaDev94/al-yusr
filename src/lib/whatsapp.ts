import { SITE_URL } from "./site";

/**
 * Message pré-rempli suivi du lien du site : WhatsApp affiche alors l'aperçu
 * du site (logo, titre, description) au-dessus du message.
 */
export function messageAvecSite(message: string, lang: string, page = ""): string {
  return `${message}\n\n${SITE_URL}/${lang}${page}`;
}

/** Numéro WhatsApp de l'Institut, au format international sans « + » (ex. 221771234567). */
export const institutWhatsApp = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "";

/** Lien « cliquer pour discuter » vers l'Institut (null si le numéro n'est pas configuré). */
export function whatsappLink(message: string, number = institutWhatsApp): string | null {
  const digits = number.replace(/\D/g, "");
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/** Normalise un numéro saisi par un élève : garde le « + » et les chiffres, ajoute +221 si absent. */
export function normalizePhone(raw: string): string | null {
  let n = raw.replace(/[^\d+]/g, "");
  if (n.startsWith("00")) n = "+" + n.slice(2);
  if (!n.startsWith("+")) n = n.length === 9 ? "+221" + n : "+" + n;
  const digits = n.slice(1);
  return /^\d{8,15}$/.test(digits) ? n : null;
}

/** Numéro lisible pour l'affichage : « +221 77 328 01 41 » pour un numéro sénégalais. */
export function formatPhone(number = institutWhatsApp): string {
  const d = number.replace(/\D/g, "");
  if (/^221\d{9}$/.test(d)) return `+221 ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8, 10)} ${d.slice(10)}`;
  return d ? `+${d}` : "";
}
