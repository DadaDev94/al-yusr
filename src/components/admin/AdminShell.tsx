"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { ExternalLink, Menu, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";

const CLE_REPLIE = "alyusr_bo_replie";

// Préférence « menu replié », gardée dans le navigateur (déplié par défaut et au rendu serveur).
const abonnes = new Set<() => void>();
const lireReplie = () => {
  try {
    return localStorage.getItem(CLE_REPLIE) === "1";
  } catch {
    return false;
  }
};
const sAbonner = (f: () => void) => {
  abonnes.add(f);
  return () => abonnes.delete(f);
};

/** Nom de la rubrique affiché dans la barre du haut, d'après l'adresse. */
function rubrique(pathname: string): string {
  const p = pathname.replace(/^\/[a-z]{2}\/admin/, "");
  if (p.startsWith("/candidats")) return "Candidats";
  if (p.startsWith("/cohorte")) return "Cohortes";
  if (p.startsWith("/equipe")) return "Équipe";
  if (p.startsWith("/compte")) return "Mon compte";
  return "Tableau de bord";
}

/**
 * Cadre du back-office : barre latérale (repliable sur ordinateur, tiroir sur mobile),
 * barre du haut avec la rubrique et le profil. La page de connexion s'affiche sans ce cadre.
 */
export function AdminShell({ lang, nav, profil, children }: { lang: string; nav: ReactNode; profil: ReactNode; children: ReactNode }) {
  const pathname = usePathname();
  const replie = useSyncExternalStore(sAbonner, lireReplie, () => false);
  // Le tiroir mobile est lié à la page où il a été ouvert : il se ferme de lui-même après une navigation.
  const [tiroirSur, setTiroirSur] = useState<string | null>(null);
  const tiroir = tiroirSur === pathname;
  const setTiroir = (ouvert: boolean) => setTiroirSur(ouvert ? pathname : null);

  useEffect(() => {
    if (!tiroir) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setTiroirSur(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [tiroir]);

  if (pathname.endsWith("/admin/connexion")) return <>{children}</>;

  const basculer = () => {
    try {
      localStorage.setItem(CLE_REPLIE, replie ? "0" : "1");
    } catch {}
    abonnes.forEach((f) => f());
  };

  const barre = (mobile: boolean) => (
    <div className="flex h-full flex-col">
      <div className={`flex h-16 items-center gap-3 border-b border-white/10 px-4 ${!mobile && replie ? "lg:justify-center lg:px-0" : ""}`}>
        <Link href={`/${lang}/admin`} className="flex min-w-0 items-center gap-3" aria-label="Al-Yusr · Tableau de bord">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-creme">
            <img src="/brand/logo-symbol.svg" alt="" width={28} height={28} className="h-7 w-7" />
          </span>
          <span className={`min-w-0 leading-tight ${!mobile && replie ? "lg:hidden" : ""}`}>
            <span className="block font-display text-base font-bold text-creme">Al-Yusr</span>
            <span className="block text-[11px] tracking-wide text-or/90">Back-office</span>
          </span>
        </Link>
        {mobile && (
          <button type="button" onClick={() => setTiroir(false)} className="ms-auto inline-flex h-9 w-9 items-center justify-center rounded-lg text-creme/80 hover:bg-white/10" aria-label="Fermer le menu">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>
      <div data-replie={!mobile && replie} className="group/nav flex-1 overflow-y-auto px-3 py-4">
        {nav}
      </div>
      <div className="border-t border-white/10 p-3">
        <a
          href={`/${lang}`}
          target="_blank"
          rel="noopener noreferrer"
          title="Voir le site public"
          className={`flex h-10 items-center gap-3 rounded-lg px-3 text-sm text-creme/70 transition-colors hover:bg-white/10 hover:text-creme ${!mobile && replie ? "lg:justify-center lg:px-0" : ""}`}
        >
          <ExternalLink className="h-4 w-4 shrink-0" />
          <span className={!mobile && replie ? "lg:sr-only" : ""}>Voir le site</span>
        </a>
        {!mobile && (
          <button
            type="button"
            onClick={basculer}
            title={replie ? "Déplier le menu" : "Replier le menu"}
            aria-label={replie ? "Déplier le menu" : "Replier le menu"}
            aria-expanded={!replie}
            className={`mt-1 hidden h-10 w-full items-center gap-3 rounded-lg px-3 text-sm text-creme/70 transition-colors hover:bg-white/10 hover:text-creme lg:flex ${replie ? "justify-center px-0" : ""}`}
          >
            {replie ? <PanelLeftOpen className="h-4 w-4 shrink-0 rtl:-scale-x-100" /> : <PanelLeftClose className="h-4 w-4 shrink-0 rtl:-scale-x-100" />}
            {!replie && <span>Replier le menu</span>}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-creme">
      {/* Barre latérale fixe (ordinateur) */}
      <aside
        aria-label="Navigation du back-office"
        className={`fixed inset-y-0 start-0 z-30 hidden bg-vert transition-[width] duration-200 lg:block ${replie ? "w-[4.5rem]" : "w-64"}`}
      >
        {barre(false)}
      </aside>

      {/* Tiroir (tablette et mobile) */}
      {tiroir && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu du back-office">
          <button type="button" aria-label="Fermer le menu" onClick={() => setTiroir(false)} className="absolute inset-0 bg-vert-fonce/50" />
          <aside className="absolute inset-y-0 start-0 w-72 max-w-[85vw] bg-vert shadow-xl">{barre(true)}</aside>
        </div>
      )}

      <div className={`transition-[padding] duration-200 ${replie ? "lg:ps-[4.5rem]" : "lg:ps-64"}`}>
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-bord bg-creme/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <button type="button" onClick={() => setTiroir(true)} className="bo-btn-icone -ms-2 lg:hidden" aria-label="Ouvrir le menu">
            <Menu className="h-5 w-5" />
          </button>
          <p className="min-w-0 truncate text-sm">
            <span className="text-vert-texte/60">Back-office</span>
            <span className="mx-2 text-vert-texte/30">/</span>
            <span className="font-semibold text-vert">{rubrique(pathname)}</span>
          </p>
          <div className="ms-auto">{profil}</div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
