// Mise en forme commune au back-office (dates, pays).

export const jour = (d: string) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
const nomsPays = new Intl.DisplayNames(["fr"], { type: "region" });
export const nomPays = (code: string) => {
  if (code === "OTHER") return "Autre pays";
  try {
    return nomsPays.of(code) ?? code;
  } catch {
    return code;
  }
};
