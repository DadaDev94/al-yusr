/** Lecture sûre des champs de formulaire reçus par les actions serveur. */
export const text = (fd: FormData, key: string, max = 200) => String(fd.get(key) ?? "").trim().slice(0, max);

export const uuid = (fd: FormData, key: string) => {
  const v = text(fd, key, 36);
  return /^[0-9a-f-]{36}$/i.test(v) ? v : null;
};

export const oneOf = <T extends string>(v: string, allowed: readonly T[]): T | null =>
  (allowed as readonly string[]).includes(v) ? (v as T) : null;

export const dateOrNull = (v: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);

/** Adresse web en https (lien Meet, Drive, YouTube…), ou null. */
export function httpsUrl(v: string): string | null {
  try {
    const u = new URL(v);
    return u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}
