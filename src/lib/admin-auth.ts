/**
 * Accès au back-office : authentification HTTP « Basic » avec ADMIN_USER / ADMIN_PASSWORD.
 * Utilisé par le proxy (pages /[lang]/admin) ET par chaque action serveur du back-office,
 * car une action serveur peut être appelée par une requête POST directe, hors de la page protégée.
 */
export function isAdminAuthorization(header: string | null): boolean {
  const user = process.env.ADMIN_USER;
  const pass = process.env.ADMIN_PASSWORD;
  if (!user || !pass || !header) return false;
  const [scheme, encoded] = header.split(" ");
  if (scheme !== "Basic" || !encoded) return false;
  let decoded: string;
  try {
    decoded = atob(encoded);
  } catch {
    return false;
  }
  const sep = decoded.indexOf(":");
  if (sep < 0) return false;
  return safeEqual(decoded.slice(0, sep), user) && safeEqual(decoded.slice(sep + 1), pass);
}

/** Comparaison à durée constante, pour ne rien laisser deviner par le temps de réponse. */
function safeEqual(a: string, b: string): boolean {
  const len = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < len; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}
