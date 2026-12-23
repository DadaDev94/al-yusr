import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries";
import { getEleve, RESSOURCES_BUCKET } from "@/lib/espace";
import { supabaseAdmin } from "@/lib/supabase";
import { whatsappLink } from "@/lib/whatsapp";
import { IconCheck, IconFleche } from "@/components/icons";
import { quitterEspace } from "./actions";

export async function generateMetadata({ params }: PageProps<"/[lang]/espace">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return { title: dict.espace.metaTitle, robots: { index: false, follow: false } };
}

export default async function EspacePage({ params, searchParams }: PageProps<"/[lang]/espace">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 md:py-14">
      <Suspense fallback={<p className="text-center">…</p>}>
        <Espace lang={lang} dict={dict} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

type Cohorte = {
  id: string;
  nom: string;
  formation: string;
  horaire: string | null;
  enseignant: string | null;
  date_debut: string | null;
  statut: "en_constitution" | "ouverte" | "complete" | "terminee" | "annulee";
  meet_url: string | null;
};
type Ligne = { appreciation: string | null; cohortes: Cohorte };
type Seance = { id: string; cohorte_id: string; date_seance: string; sujet: string | null };
type Presence = { seance_id: string; statut: "present" | "absent" | "excuse"; appreciation: string | null };
type Etape = { id: string; cohorte_id: string; titre: string; atteinte_le: string | null };
type Ressource = {
  id: string;
  cohorte_id: string;
  type: "devoir" | "ressource";
  titre: string;
  description: string | null;
  lien: string | null;
  fichier_path: string | null;
  fichier_nom: string | null;
  echeance: string | null;
};

const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));

async function Espace({
  lang,
  dict,
  searchParams,
}: {
  lang: Locale;
  dict: Dictionary;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const t = dict.espace;
  const eleve = await getEleve();
  const sp = await searchParams;
  const dateFmt = new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric", numberingSystem: "latn" });
  const date = (d: string) => dateFmt.format(new Date(`${d.slice(0, 10)}T12:00:00`));
  const contact = whatsappLink(t.lostLinkMessage);

  if (!eleve) {
    return (
      <section className="carte mx-auto max-w-xl p-8 text-center">
        <h1 className="font-display text-3xl font-bold text-vert">{t.noAccessTitle}</h1>
        {sp.lien === "invalide" && (
          <p role="alert" className="mt-5 rounded-xl border border-or bg-or-clair p-4 text-sm">
            {t.invalidLink}
          </p>
        )}
        <p className="mt-5 text-vert-texte/85">{t.noAccessText}</p>
        {contact && (
          <a href={contact} target="_blank" rel="noopener noreferrer" className="btn-primary mt-6">
            {t.lostLink}
          </a>
        )}
      </section>
    );
  }

  const db = supabaseAdmin()!;
  const { data: lignes } = await db
    .from("cohorte_membres")
    .select("appreciation, cohortes(id, nom, formation, horaire, enseignant, date_debut, statut, meet_url)")
    .eq("candidature_id", eleve.id);
  const cohortes = ((lignes ?? []) as unknown as Ligne[]).filter((l) => l.cohortes && l.cohortes.statut !== "annulee");
  const ids = cohortes.map((l) => l.cohortes.id);

  const [sea, pre, eta, res] = ids.length
    ? await Promise.all([
        db.from("seances").select("id, cohorte_id, date_seance, sujet").in("cohorte_id", ids).order("date_seance", { ascending: false }),
        db.from("presences").select("seance_id, statut, appreciation").eq("candidature_id", eleve.id),
        db.from("etapes").select("id, cohorte_id, titre, atteinte_le").in("cohorte_id", ids).order("ordre"),
        db
          .from("ressources")
          .select("id, cohorte_id, type, titre, description, lien, fichier_path, fichier_nom, echeance")
          .in("cohorte_id", ids)
          .order("created_at", { ascending: false }),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }];
  const seances = (sea.data ?? []) as Seance[];
  const presences = new Map(((pre.data ?? []) as Presence[]).map((p) => [p.seance_id, p]));
  const etapes = (eta.data ?? []) as Etape[];
  const ressources = (res.data ?? []) as Ressource[];

  const fichiers = ressources.map((r) => r.fichier_path).filter((p): p is string => !!p);
  const urls = new Map<string, string>();
  if (fichiers.length) {
    const { data } = await db.storage.from(RESSOURCES_BUCKET).createSignedUrls(fichiers, 3600);
    data?.forEach((u) => u.path && u.signedUrl && urls.set(u.path, u.signedUrl));
  }

  const nomFormation = (f: string) => (dict.formations.items as Record<string, { name: string }>)[f]?.name ?? f;
  const titreSection = "font-display text-lg font-bold text-vert";
  const badgePresence = { present: "bg-vert-clair text-vert", absent: "bg-red-50 text-red-800", excuse: "bg-or-clair text-or-texte" };

  return (
    <>
      <header>
        <p className="surtitre">{t.title}</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-vert md:text-4xl">{fill(t.greeting, { prenom: eleve.prenom })}</h1>
        <p className="mt-2 text-vert-texte/85">{t.intro}</p>
      </header>

      {cohortes.length === 0 && <p className="carte mt-8 p-6">{t.noCohort}</p>}

      <div className="mt-8 space-y-10">
        {cohortes.map(({ cohortes: c, appreciation }) => {
          const sesSeances = seances.filter((s) => s.cohorte_id === c.id);
          const saisies = sesSeances.filter((s) => presences.has(s.id));
          const taux = saisies.length
            ? Math.round((100 * saisies.filter((s) => presences.get(s.id)!.statut === "present").length) / saisies.length)
            : null;
          const sesEtapes = etapes.filter((e) => e.cohorte_id === c.id);
          const atteintes = sesEtapes.filter((e) => e.atteinte_le).length;
          const devoirs = ressources.filter((r) => r.cohorte_id === c.id && r.type === "devoir");
          const docs = ressources.filter((r) => r.cohorte_id === c.id && r.type === "ressource");
          const liens = (r: Ressource) => (
            <span className="mt-1 flex flex-wrap gap-3 text-sm">
              {r.lien && (
                <a href={r.lien} target="_blank" rel="noopener noreferrer" className="font-semibold text-vert underline underline-offset-4">
                  {t.open}
                </a>
              )}
              {r.fichier_path && urls.get(r.fichier_path) && (
                <a href={urls.get(r.fichier_path)} target="_blank" rel="noopener noreferrer" className="font-semibold text-vert underline underline-offset-4">
                  {r.fichier_nom ?? t.open}
                </a>
              )}
            </span>
          );

          return (
            <article key={c.id} className="space-y-4">
              {/* Cohorte et lien du cours */}
              <section className="motif-or relative overflow-hidden rounded-3xl bg-vert p-6 text-creme shadow-xl md:p-8">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-or md:text-3xl">{nomFormation(c.formation)}</h2>
                    <p className="mt-1 text-sm text-creme/75">{c.nom}</p>
                  </div>
                  <span className="rounded-full bg-or/20 px-3 py-1 text-xs font-semibold text-or">{t.status[c.statut]}</span>
                </div>
                <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-3">
                  {c.horaire && (
                    <div>
                      <dt className="text-creme/60">{t.schedule}</dt>
                      <dd className="font-semibold">{c.horaire}</dd>
                    </div>
                  )}
                  {c.enseignant && (
                    <div>
                      <dt className="text-creme/60">{t.teacher}</dt>
                      <dd className="font-semibold">{c.enseignant}</dd>
                    </div>
                  )}
                  {c.date_debut && (
                    <div>
                      <dt className="text-creme/60">{t.start}</dt>
                      <dd className="font-semibold">{date(c.date_debut)}</dd>
                    </div>
                  )}
                </dl>
                {c.meet_url && c.statut !== "terminee" ? (
                  <a href={c.meet_url} target="_blank" rel="noopener noreferrer" className="btn-gold mt-6 w-full sm:w-auto">
                    {t.join}
                    <IconFleche className="h-4 w-4" />
                  </a>
                ) : (
                  c.statut !== "terminee" && <p className="mt-6 text-sm text-creme/75">{t.meetSoon}</p>
                )}
              </section>

              {appreciation && (
                <section className="carte border-s-4 border-or p-5">
                  <h3 className={titreSection}>{t.feedback}</h3>
                  <p className="mt-2 whitespace-pre-line">{appreciation}</p>
                </section>
              )}

              <div className="grid gap-4 md:grid-cols-2">
                {/* Progression */}
                <section className="carte p-5">
                  <h3 className={titreSection}>{t.progress}</h3>
                  {sesEtapes.length === 0 ? (
                    <p className="mt-2 text-sm text-vert-texte/70">{t.noSteps}</p>
                  ) : (
                    <>
                      <p className="mt-1 text-sm text-vert-texte/80">{fill(t.stepsDone, { n: atteintes, total: sesEtapes.length })}</p>
                      <div className="mt-3 h-2 overflow-hidden rounded-full bg-creme-fonce" aria-hidden="true">
                        <div className="h-full rounded-full bg-vert" style={{ width: `${(100 * atteintes) / sesEtapes.length}%` }} />
                      </div>
                      <ol className="mt-4 space-y-2">
                        {sesEtapes.map((e, i) => (
                          <li key={e.id} className="flex items-center gap-3 text-sm">
                            <span
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                                e.atteinte_le ? "bg-vert text-creme" : "border border-vert/25 text-vert"
                              }`}
                            >
                              {e.atteinte_le ? <IconCheck className="h-3.5 w-3.5" /> : i + 1}
                            </span>
                            <span className={e.atteinte_le ? "font-medium" : "text-vert-texte/75"}>{e.titre}</span>
                          </li>
                        ))}
                      </ol>
                    </>
                  )}
                </section>

                {/* Présences */}
                <section className="carte p-5">
                  <h3 className={titreSection}>{t.attendance}</h3>
                  {saisies.length === 0 ? (
                    <p className="mt-2 text-sm text-vert-texte/70">{t.noSessions}</p>
                  ) : (
                    <>
                      <p className="mt-1 text-sm font-semibold text-vert">{fill(t.attendanceRate, { p: taux! })}</p>
                      <ul className="mt-3 space-y-3">
                        {saisies.map((s) => {
                          const p = presences.get(s.id)!;
                          return (
                            <li key={s.id} className="text-sm">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-medium">{date(s.date_seance)}</span>
                                {s.sujet && <span className="text-vert-texte/75">· {s.sujet}</span>}
                                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${badgePresence[p.statut]}`}>{t.presence[p.statut]}</span>
                              </div>
                              {p.appreciation && <p className="mt-1 rounded-lg bg-creme px-3 py-2 text-vert-texte/90">{p.appreciation}</p>}
                            </li>
                          );
                        })}
                      </ul>
                    </>
                  )}
                </section>

                {/* Devoirs */}
                <section className="carte p-5">
                  <h3 className={titreSection}>{t.homework}</h3>
                  {devoirs.length === 0 ? (
                    <p className="mt-2 text-sm text-vert-texte/70">{t.nothing}</p>
                  ) : (
                    <ul className="mt-3 space-y-4">
                      {devoirs.map((r) => (
                        <li key={r.id}>
                          <p className="font-semibold text-vert">{r.titre}</p>
                          {r.echeance && <p className="text-xs font-semibold text-or-texte">{fill(t.dueOn, { date: date(r.echeance) })}</p>}
                          {r.description && <p className="mt-1 whitespace-pre-line text-sm text-vert-texte/85">{r.description}</p>}
                          {liens(r)}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                {/* Ressources */}
                <section className="carte p-5">
                  <h3 className={titreSection}>{t.resources}</h3>
                  {docs.length === 0 ? (
                    <p className="mt-2 text-sm text-vert-texte/70">{t.nothing}</p>
                  ) : (
                    <ul className="mt-3 space-y-4">
                      {docs.map((r) => (
                        <li key={r.id}>
                          <p className="font-semibold text-vert">{r.titre}</p>
                          {r.description && <p className="mt-1 whitespace-pre-line text-sm text-vert-texte/85">{r.description}</p>}
                          {liens(r)}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            </article>
          );
        })}
      </div>

      <footer className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-vert/10 pt-6 text-sm text-vert-texte/70">
        <p>{t.private}</p>
        <form action={quitterEspace}>
          <input type="hidden" name="lang" value={lang} />
          <button type="submit" className="rounded-full border border-vert/20 px-4 py-1.5 font-semibold text-vert hover:bg-vert/5">
            {t.leave}
          </button>
        </form>
      </footer>
    </>
  );
}
