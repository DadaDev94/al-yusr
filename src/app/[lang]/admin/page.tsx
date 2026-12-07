import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { hasLocale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries";
import {
  COHORTE_CAPACITE_MAX,
  COHORTE_SEUIL_OUVERTURE,
  creneaux,
  formations,
  niveaux,
  trioModules,
} from "@/lib/catalog";
import { EVALUATIONS_BUCKET, supabaseAdmin } from "@/lib/supabase";
import { whatsappLink } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Back-office", robots: { index: false } };

type Candidature = {
  id: string;
  created_at: string;
  prenom: string;
  nom: string;
  genre: "F" | "M";
  whatsapp: string;
  pays: string;
  zone_tarifaire: "national" | "diaspora";
  formations: string[];
  trio_modules: string[];
  creneaux: string[];
  niveau_declare: string;
  statut: string;
  evaluations: { audio_path: string | null; qcm_score: number | null; qcm_total: number | null; sans_lecture: boolean }[];
};

export default async function AdminPage({ params }: PageProps<"/[lang]/admin">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="font-display text-3xl font-bold text-vert">Back-office · Constitution des cohortes</h1>
      <p className="mt-2 text-sm">
        Règle d&apos;ouverture : moins de {COHORTE_SEUIL_OUVERTURE} confirmés → attente ou regroupement ·
        {" "}{COHORTE_SEUIL_OUVERTURE} à {COHORTE_CAPACITE_MAX} → ouverture · plus de {COHORTE_CAPACITE_MAX} → nouvelle cohorte.
      </p>
      <Suspense fallback={<p className="mt-8">Chargement…</p>}>
        <Dashboard dict={dict} />
      </Suspense>
    </div>
  );
}

const statutsActifs = ["nouveau", "qualifie", "evalue", "confirme", "paye"];

function Jauge({ n }: { n: number }) {
  const cohortes = Math.ceil(n / COHORTE_CAPACITE_MAX);
  const color = n >= COHORTE_SEUIL_OUVERTURE ? "bg-vert text-creme" : n > 0 ? "bg-or/40" : "bg-black/5 opacity-50";
  return (
    <span className={`inline-flex min-w-12 flex-col items-center rounded-lg px-2 py-1 text-sm ${color}`}>
      <strong>{n}</strong>
      {n > COHORTE_CAPACITE_MAX && <span className="text-[10px]">{cohortes} cohortes</span>}
    </span>
  );
}

async function Dashboard({ dict }: { dict: Dictionary }) {
  await connection(); // toujours lu à la requête, jamais figé au build
  const db = supabaseAdmin();
  if (!db) {
    return (
      <p className="mt-8 rounded-lg bg-or/20 p-4">
        Base de données non connectée. Renseignez SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY (voir README).
      </p>
    );
  }

  const { data, error } = await db
    .from("candidatures")
    .select("id, created_at, prenom, nom, genre, whatsapp, pays, zone_tarifaire, formations, trio_modules, creneaux, niveau_declare, statut, evaluations(audio_path, qcm_score, qcm_total, sans_lecture)")
    .order("created_at", { ascending: false });
  if (error) return <p className="mt-8 text-red-700">Erreur : {error.message}</p>;

  const rows = (data ?? []) as Candidature[];
  const actifs = rows.filter((r) => statutsActifs.includes(r.statut));
  const confirmes = actifs.filter((r) => r.statut === "confirme" || r.statut === "paye");

  // Lignes de formation : chaque module du Trio est une ligne de cohorte à part.
  const lignes = [
    ...trioModules.map((m) => ({
      key: m,
      label: dict.formations.items.trio.modules[m].split(":")[0],
      match: (r: Candidature) => r.trio_modules.includes(m),
    })),
    ...formations.filter((f) => f !== "trio").map((f) => ({
      key: f,
      label: dict.formations.items[f].name,
      match: (r: Candidature) => r.formations.includes(f),
    })),
  ];

  const signed = new Map<string, string>();
  const paths = rows.flatMap((r) => r.evaluations.map((e) => e.audio_path).filter((p): p is string => !!p));
  if (paths.length) {
    const { data: urls } = await db.storage.from(EVALUATIONS_BUCKET).createSignedUrls(paths, 3600);
    urls?.forEach((u) => u.path && u.signedUrl && signed.set(u.path, u.signedUrl));
  }

  const kpi = [
    { label: "Candidatures", value: rows.length },
    { label: "Évaluées", value: rows.filter((r) => r.evaluations.length > 0).length },
    { label: "Confirmées / payées", value: confirmes.length },
    { label: "Diaspora", value: `${rows.length ? Math.round((rows.filter((r) => r.zone_tarifaire === "diaspora").length / rows.length) * 100) : 0} %` },
  ];

  return (
    <>
      <div className="mt-8 grid gap-4 sm:grid-cols-4">
        {kpi.map((k) => (
          <div key={k.label} className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="text-sm opacity-75">{k.label}</p>
            <p className="font-display text-3xl font-bold text-vert">{k.value}</p>
          </div>
        ))}
      </div>

      <h2 className="mt-10 font-display text-xl font-bold text-vert">Demande active par formation et créneau</h2>
      <p className="text-sm opacity-75">Candidatures non désistées. En vert : seuil d&apos;ouverture atteint.</p>
      <div className="mt-4 overflow-x-auto rounded-2xl bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-vert text-creme">
            <tr>
              <th className="p-3 text-start">Formation</th>
              {creneaux.map((c) => <th key={c} className="p-3">{dict.slots[c]}</th>)}
              <th className="p-3">Total</th>
              <th className="p-3">Confirmés</th>
            </tr>
          </thead>
          <tbody>
            {lignes.map((l) => {
              const inLine = actifs.filter(l.match);
              return (
                <tr key={l.key} className="border-t border-vert/10">
                  <td className="p-3 font-medium">{l.label}</td>
                  {creneaux.map((c) => (
                    <td key={c} className="p-3 text-center"><Jauge n={inLine.filter((r) => r.creneaux.includes(c)).length} /></td>
                  ))}
                  <td className="p-3 text-center font-bold">{inLine.length}</td>
                  <td className="p-3 text-center"><Jauge n={confirmes.filter(l.match).length} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h2 className="mt-10 font-display text-xl font-bold text-vert">Niveau de lecture déclaré</h2>
      <div className="mt-4 flex flex-wrap gap-3">
        {niveaux.map((n) => (
          <span key={n} className="rounded-full bg-white px-4 py-2 text-sm shadow-sm">
            {dict.levelsList[n].split(":")[0]} : <strong>{rows.filter((r) => r.niveau_declare === n).length}</strong>
          </span>
        ))}
      </div>

      <h2 className="mt-10 font-display text-xl font-bold text-vert">Candidats</h2>
      <div className="mt-4 overflow-x-auto rounded-2xl bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-vert-clair text-start">
            <tr>
              <th className="p-3 text-start">Nom</th>
              <th className="p-3 text-start">Zone</th>
              <th className="p-3 text-start">Formations</th>
              <th className="p-3 text-start">Niveau déclaré</th>
              <th className="p-3 text-start">Test</th>
              <th className="p-3 text-start">Statut</th>
              <th className="p-3 text-start">Contact</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const ev = r.evaluations[0];
              const wa = whatsappLink(`Assalamu alaykum ${r.prenom}, ici l'Institut Al-Yusr.`, r.whatsapp);
              return (
                <tr key={r.id} className="border-t border-vert/10 align-top">
                  <td className="p-3">{r.prenom} {r.nom} <span className="opacity-60">({r.genre})</span></td>
                  <td className="p-3">{r.pays} · {r.zone_tarifaire}</td>
                  <td className="p-3">
                    {r.formations.filter((f) => f !== "trio").join(", ")}
                    {r.trio_modules.length > 0 && <> {r.formations.length > 1 && "· "}Trio : {r.trio_modules.join(", ")}</>}
                  </td>
                  <td className="p-3">{r.niveau_declare}</td>
                  <td className="p-3">
                    {!ev ? <span className="opacity-60">à passer</span> : (
                      <div className="space-y-1">
                        <div>QCM {ev.qcm_score}/{ev.qcm_total}</div>
                        {ev.sans_lecture && <div className="opacity-70">ne lit pas encore</div>}
                        {ev.audio_path && signed.get(ev.audio_path) && (
                          <audio controls preload="none" src={signed.get(ev.audio_path)} className="h-8 w-52" />
                        )}
                      </div>
                    )}
                  </td>
                  <td className="p-3">{r.statut}</td>
                  <td className="p-3">
                    {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="font-medium text-[#128C7E] underline">WhatsApp</a>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
