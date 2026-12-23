"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { COOKIE_ESPACE } from "@/lib/espace";

/** Ferme l'espace sur cet appareil (le lien personnel reste valable pour revenir). */
export async function quitterEspace(fd: FormData) {
  const lang = String(fd.get("lang") ?? "");
  (await cookies()).delete(COOKIE_ESPACE);
  redirect(`/${hasLocale(lang) ? lang : "fr"}/espace`);
}
