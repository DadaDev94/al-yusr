"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** En-tête, pied de page et bouton WhatsApp du site public : masqués dans le back-office, qui a sa propre navigation. */
export function ChromePublic({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (/^\/[a-z]{2}\/admin(\/|$)/.test(pathname)) return null;
  return children;
}

/** Zone principale du site public ; le back-office a son propre <main> (un seul repère « contenu principal » par page). */
export function ZonePrincipale({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (/^\/[a-z]{2}\/admin(\/|$)/.test(pathname)) return <div className="flex-1">{children}</div>;
  return <main className="flex-1">{children}</main>;
}
