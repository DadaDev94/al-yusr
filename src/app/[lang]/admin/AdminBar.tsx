import Link from "next/link";
import { redirect } from "next/navigation";
import { getMembre, type Membre } from "@/lib/auth";
import { deconnexion } from "./session-actions";

type Page = "tableau" | "equipe" | "compte";

/**
 * Vérifie la session et affiche la barre du back-office.
 * Sans membre actif → page de connexion ; mot de passe provisoire → page « Mon compte ».
 */
export async function exigerMembre(lang: string, page: Page, { adminSeulement = false } = {}): Promise<Membre> {
  const m = await getMembre();
  if (!m) redirect(`/${lang}/admin/connexion`);
  if (m.doit_changer_mdp && page !== "compte") redirect(`/${lang}/admin/compte`);
  if (adminSeulement && m.role !== "admin") redirect(`/${lang}/admin`);
  return m;
}

export function AdminBar({ lang, membre, page }: { lang: string; membre: Membre; page: Page }) {
  const liens: { id: Page; href: string; label: string; visible: boolean }[] = [
    { id: "tableau", href: `/${lang}/admin`, label: "Tableau de bord", visible: !membre.doit_changer_mdp },
    { id: "equipe", href: `/${lang}/admin/equipe`, label: "Équipe", visible: membre.role === "admin" && !membre.doit_changer_mdp },
    { id: "compte", href: `/${lang}/admin/compte`, label: "Mon compte", visible: true },
  ];
  return (
    <div className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl bg-white px-5 py-3 shadow-sm">
      <nav aria-label="Back-office" className="flex flex-wrap gap-1">
        {liens
          .filter((l) => l.visible)
          .map((l) => (
            <Link
              key={l.id}
              href={l.href}
              aria-current={page === l.id ? "page" : undefined}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold ${page === l.id ? "bg-vert text-creme" : "text-vert hover:bg-vert/5"}`}
            >
              {l.label}
            </Link>
          ))}
      </nav>
      <div className="ms-auto flex items-center gap-3 text-sm">
        <span>
          {membre.nom}{" "}
          <span className="rounded-full bg-or-clair px-2 py-0.5 text-xs text-or-texte">
            {membre.role === "admin" ? "Administrateur" : "Membre"}
          </span>
        </span>
        <form action={deconnexion}>
          <input type="hidden" name="lang" value={lang} />
          <button type="submit" className="rounded-full border border-vert/20 px-3 py-1 text-xs font-semibold text-vert hover:bg-vert/5">
            Se déconnecter
          </button>
        </form>
      </div>
    </div>
  );
}
