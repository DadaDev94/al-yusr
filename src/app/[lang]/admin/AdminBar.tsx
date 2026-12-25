import { redirect } from "next/navigation";
import { getMembre, type Membre } from "@/lib/auth";

type Page = "tableau" | "candidats" | "cohortes" | "equipe" | "compte";

/**
 * Vérifie la session de la page demandée.
 * Sans membre actif → page de connexion ; mot de passe provisoire → page « Mon compte ».
 * (La navigation elle-même est dans le layout du back-office.)
 */
export async function exigerMembre(lang: string, page: Page, { adminSeulement = false } = {}): Promise<Membre> {
  const m = await getMembre();
  if (!m) redirect(`/${lang}/admin/connexion`);
  if (m.doit_changer_mdp && page !== "compte") redirect(`/${lang}/admin/compte`);
  if (adminSeulement && m.role !== "admin") redirect(`/${lang}/admin`);
  return m;
}
