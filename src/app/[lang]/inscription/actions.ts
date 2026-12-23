"use server";

import { hasLocale } from "@/i18n/config";
import {
  countries,
  creneaux,
  formations,
  niveaux,
  trioModules,
  zoneFromCountry,
} from "@/lib/catalog";
import { supabaseAdmin } from "@/lib/supabase";
import { normalizePhone } from "@/lib/whatsapp";

export type InscriptionState =
  | { status: "idle" }
  | { status: "error"; error: "required" | "server" }
  | { status: "success"; id: string; demo: boolean };

const pick = <T extends string>(values: FormDataEntryValue[], allowed: readonly T[]) =>
  values.map(String).filter((v): v is T => (allowed as readonly string[]).includes(v));

const text = (fd: FormData, key: string, max = 120) => String(fd.get(key) ?? "").trim().slice(0, max);

export async function submitInscription(
  _prev: InscriptionState,
  fd: FormData,
): Promise<InscriptionState> {
  // Champ piège anti-robots : rempli uniquement par les robots.
  if (text(fd, "website")) return { status: "success", id: "", demo: true };

  const locale = text(fd, "locale", 2);
  const prenom = text(fd, "prenom");
  const nom = text(fd, "nom");
  const genre = text(fd, "genre", 1);
  const whatsapp = normalizePhone(text(fd, "whatsapp", 30));
  const email = text(fd, "email", 200) || null;
  const pays = text(fd, "pays", 5);
  const ville = text(fd, "ville") || null;
  const niveau = text(fd, "niveau", 20);
  const message = text(fd, "message", 1000) || null;
  const consent = fd.get("consent") === "on";

  const formationsChosen = new Set(pick(fd.getAll("formations"), formations));
  // Colonne conservée pour le suivi des cohortes : le Trio compte pour ses trois matières.
  const modules = formationsChosen.has("trio") ? [...trioModules] : [];
  const creneauxChosen = pick(fd.getAll("creneaux"), creneaux);

  if (
    !hasLocale(locale) ||
    !prenom || !nom ||
    (genre !== "F" && genre !== "M") ||
    !whatsapp ||
    !(countries as readonly string[]).includes(pays) ||
    !(niveaux as readonly string[]).includes(niveau) ||
    formationsChosen.size === 0 ||
    creneauxChosen.length === 0 ||
    !consent
  ) {
    return { status: "error", error: "required" };
  }

  const row = {
    locale,
    prenom,
    nom,
    genre,
    whatsapp,
    email,
    pays,
    ville,
    zone_tarifaire: zoneFromCountry(pays),
    formations: [...formationsChosen],
    trio_modules: modules,
    creneaux: creneauxChosen,
    niveau_declare: niveau,
    message,
    consentement_whatsapp: consent,
  };

  const db = supabaseAdmin();
  if (!db) {
    console.info("[démo] pré-inscription non enregistrée :", row);
    return { status: "success", id: crypto.randomUUID(), demo: true };
  }

  const { data, error } = await db.from("candidatures").insert(row).select("id").single();
  if (error || !data) {
    console.error("Erreur d'enregistrement de la candidature", error);
    return { status: "error", error: "server" };
  }
  return { status: "success", id: data.id, demo: false };
}
