import { NextResponse, type NextRequest } from "next/server";
import { hasLocale } from "@/i18n/config";
import { COOKIE_ESPACE, DUREE_SESSION_ESPACE, empreinte, jetonValide } from "@/lib/espace";
import { supabaseAdmin } from "@/lib/supabase";

/**
 * Lien personnel envoyé sur WhatsApp : /fr/espace/acces?t=… → dépose le jeton dans un cookie
 * protégé puis renvoie vers /fr/espace, pour que le jeton ne reste ni dans l'adresse ni dans l'historique.
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/[lang]/espace/acces">) {
  const { lang: brut } = await ctx.params;
  const lang = hasLocale(brut) ? brut : "fr";
  const jeton = request.nextUrl.searchParams.get("t");
  const cible = new URL(`/${lang}/espace`, request.url);

  const db = supabaseAdmin();
  const { data } =
    jetonValide(jeton) && db
      ? await db.from("candidatures").select("id").eq("acces_hash", empreinte(jeton)).maybeSingle()
      : { data: null };

  if (!data || !jetonValide(jeton)) {
    cible.searchParams.set("lien", "invalide");
    const res = NextResponse.redirect(cible, 303);
    res.cookies.delete(COOKIE_ESPACE);
    return res;
  }

  await db!.from("candidatures").update({ acces_vu_le: new Date().toISOString() }).eq("id", data.id);
  const res = NextResponse.redirect(cible, 303);
  res.cookies.set(COOKIE_ESPACE, jeton, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DUREE_SESSION_ESPACE,
  });
  res.headers.set("Cache-Control", "private, no-store");
  res.headers.set("Referrer-Policy", "no-referrer");
  return res;
}
