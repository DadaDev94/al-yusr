import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, hasLocale, type Locale } from "@/i18n/config";
import { createServerClient } from "@supabase/ssr";

function preferredLocale(request: NextRequest): Locale {
  const cookie = request.cookies.get("NEXT_LOCALE")?.value;
  if (cookie && hasLocale(cookie)) return cookie;

  const header = request.headers.get("accept-language") ?? "";
  const ranked = header
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { lang: tag.slice(0, 2).toLowerCase(), q: q ? Number(q) : 1 };
    })
    .sort((a, b) => b.q - a.q);
  for (const { lang } of ranked) if (hasLocale(lang)) return lang;
  return defaultLocale;
}

/**
 * Back-office : rafraîchit la session Supabase (cookies) et renvoie vers la page de connexion
 * toute personne non connectée. Les pages et actions revérifient le compte (actif, rôle) côté serveur.
 */
async function protegerBackOffice(request: NextRequest, lang: string) {
  let response = NextResponse.next({ request });
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  const connexion = `/${lang}/admin/connexion`;
  const surConnexion = request.nextUrl.pathname === connexion;

  let connecte = false;
  if (url && key) {
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list, headers) => {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          Object.entries(headers).forEach(([k, v]) => response.headers.set(k, v));
        },
      },
    });
    const { data } = await supabase.auth.getUser();
    connecte = !!data.user;
  }

  if (!connecte && !surConnexion) {
    const target = request.nextUrl.clone();
    target.pathname = connexion;
    target.search = "";
    if (request.method === "GET") target.searchParams.set("suite", request.nextUrl.pathname + request.nextUrl.search);
    return NextResponse.redirect(target);
  }
  // Pages de session : jamais mises en cache par un CDN.
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const first = pathname.split("/")[1] ?? "";

  if (!hasLocale(first)) {
    request.nextUrl.pathname = `/${preferredLocale(request)}${pathname === "/" ? "" : pathname}`;
    return NextResponse.redirect(request.nextUrl);
  }

  if (pathname.split("/")[2] === "admin") return protegerBackOffice(request, first);

  // Espace élève : pages personnelles, jamais mises en cache par un CDN.
  if (pathname.split("/")[2] === "espace") {
    const response = NextResponse.next();
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next|api|brand|icon.svg|favicon.ico|robots.txt|sitemap.xml).*)"],
};
