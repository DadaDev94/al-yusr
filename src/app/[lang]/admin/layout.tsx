import { Suspense } from "react";
import { LogOut } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { NavLiens, type LienNav } from "@/components/admin/NavLiens";
import { getMembre } from "@/lib/auth";
import { deconnexion } from "./session-actions";

/** Cadre commun à toutes les pages du back-office (sauf la connexion, affichée seule). */
export default async function AdminLayout({ children, params }: LayoutProps<"/[lang]/admin">) {
  const { lang } = await params;
  return (
    <AdminShell
      lang={lang}
      nav={
        <Suspense fallback={<NavSquelette />}>
          <NavAdmin lang={lang} />
        </Suspense>
      }
      profil={
        <Suspense fallback={<div className="bo-skel h-9 w-40" />}>
          <ProfilAdmin lang={lang} />
        </Suspense>
      }
    >
      {children}
    </AdminShell>
  );
}

async function NavAdmin({ lang }: { lang: string }) {
  const m = await getMembre();
  if (!m) return null;
  const base = `/${lang}/admin`;
  const complet = !m.doit_changer_mdp; // mot de passe provisoire : seule la page « Mon compte » est accessible
  const liens: LienNav[] = [
    ...(complet
      ? ([
          { id: "tableau", href: base, label: "Tableau de bord" },
          { id: "candidats", href: `${base}/candidats`, label: "Candidats" },
          { id: "cohortes", href: `${base}/cohortes`, label: "Cohortes" },
        ] as LienNav[])
      : []),
    ...(complet && m.role === "admin" ? ([{ id: "equipe", href: `${base}/equipe`, label: "Équipe" }] as LienNav[]) : []),
    { id: "compte", href: `${base}/compte`, label: "Mon compte" },
  ];
  return <NavLiens liens={liens} />;
}

function NavSquelette() {
  return (
    <div className="space-y-2" aria-hidden>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-10 animate-pulse rounded-lg bg-white/8" />
      ))}
    </div>
  );
}

async function ProfilAdmin({ lang }: { lang: string }) {
  const m = await getMembre();
  if (!m) return null;
  const initiales = m.nom
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
  return (
    <div className="flex items-center gap-3">
      <div className="hidden text-end leading-tight sm:block">
        <p className="text-sm font-semibold text-vert">{m.nom}</p>
        <p className="text-xs text-vert-texte/60">{m.role === "admin" ? "Administrateur" : "Membre"}</p>
      </div>
      <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-full bg-vert text-xs font-bold text-or">
        {initiales || "?"}
      </span>
      <form action={deconnexion}>
        <input type="hidden" name="lang" value={lang} />
        <button type="submit" className="bo-btn-icone" title="Se déconnecter" aria-label="Se déconnecter">
          <LogOut className="h-[18px] w-[18px] rtl:-scale-x-100" />
        </button>
      </form>
    </div>
  );
}
