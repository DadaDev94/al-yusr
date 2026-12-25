"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { CLE_CANDIDATURE } from "@/lib/evaluation";

type Props = {
  lang: string;
  t: { noLink: string; resumeText: string; resumeCta: string };
  inscription: string;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Pré-inscription gardée sur cet appareil (null au rendu serveur et s'il n'y en a pas). */
function lireCandidature(): string | null {
  try {
    const v = localStorage.getItem(CLE_CANDIDATURE);
    return v && UUID.test(v) ? v : null;
  } catch {
    return null;
  }
}
const sansAbonnement = () => () => {};

/** Page « Test de niveau » ouverte sans lien : propose la pré-inscription faite sur cet appareil, s'il y en a une. */
export function ReprendreTest({ lang, t, inscription }: Props) {
  const id = useSyncExternalStore(sansAbonnement, lireCandidature, () => null);

  return (
    <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
      {id ? (
        <>
          <p>{t.resumeText}</p>
          <Link href={`/${lang}/evaluation?c=${id}`} className="btn-primary mt-6">{t.resumeCta}</Link>
        </>
      ) : (
        <>
          <p className="mx-auto max-w-md">{t.noLink}</p>
          <Link href={`/${lang}/inscription`} className="btn-primary mt-6">{inscription}</Link>
        </>
      )}
    </div>
  );
}
