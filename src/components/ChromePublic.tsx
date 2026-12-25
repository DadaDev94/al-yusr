"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** En-tête, pied de page et bouton WhatsApp du site public : masqués dans le back-office, qui a sa propre navigation. */
export function ChromePublic({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (/^\/[a-z]{2}\/admin(\/|$)/.test(pathname)) return null;
  return children;
}
