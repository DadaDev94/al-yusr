"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { KeyRound, LayoutDashboard, Layers, UserCog, Users } from "lucide-react";

const icones = { tableau: LayoutDashboard, candidats: Users, cohortes: Layers, equipe: UserCog, compte: KeyRound };
export type LienNav = { id: keyof typeof icones; href: string; label: string };

/** Liens de la barre latérale ; la rubrique active est repérée par l'adresse. */
export function NavLiens({ liens }: { liens: LienNav[] }) {
  const pathname = usePathname();
  const actif = (l: LienNav) =>
    l.id === "tableau" ? pathname === l.href : l.id === "cohortes" || l.id === "candidats" ? pathname.startsWith(l.href.replace(/s$/, "")) : pathname.startsWith(l.href);
  return (
    <nav>
      <ul className="space-y-1">
        {liens.map((l) => {
          const Icone = icones[l.id];
          const estActif = actif(l);
          return (
            <li key={l.id}>
              <Link
                href={l.href}
                title={l.label}
                aria-current={estActif ? "page" : undefined}
                className={`relative flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors group-data-[replie=true]/nav:lg:justify-center group-data-[replie=true]/nav:lg:px-0 ${
                  estActif ? "bg-white/12 text-creme" : "text-creme/70 hover:bg-white/8 hover:text-creme"
                }`}
              >
                {estActif && <span aria-hidden className="absolute inset-y-2 start-0 w-1 rounded-e-full bg-or" />}
                <Icone className={`h-[18px] w-[18px] shrink-0 ${estActif ? "text-or" : ""}`} />
                <span className="truncate group-data-[replie=true]/nav:lg:sr-only">{l.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
