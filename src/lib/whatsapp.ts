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
