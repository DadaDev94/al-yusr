import ExcelJS from "exceljs";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { statutCandidatureLabel } from "@/lib/admin";
import { getMembre } from "@/lib/auth";
import { chargerDonnees } from "../../donnees";
import { appliquerFiltres, lireFiltres } from "../../filtres";
import { nomPays } from "../../format";

/**
 * Export Excel de la liste des candidats, avec les filtres et le tri de la page (sans pagination).
 * Réservé aux membres connectés de l'équipe.
 */
export async function GET(request: Request, { params }: RouteContext<"/[lang]/admin/candidats/export">) {
  const { lang } = await params;
  if (!hasLocale(lang)) return new Response("Introuvable", { status: 404 });
  const membre = await getMembre();
  if (!membre || membre.doit_changer_mdp) return new Response("Accès réservé à l'équipe.", { status: 401 });

  const d = await chargerDonnees();
  if (!d.ok) return new Response(d.erreur, { status: 503 });
  const dict = await getDictionary(lang);
  const f = lireFiltres(new URL(request.url).searchParams);
  const lignes = appliquerFiltres(d.rows, f);
  const cohorteNom = new Map(d.cohortes.map((c) => [c.id, c.nom]));
  const nomFormation = (id: string) => (dict.formations.items as Record<string, { name: string }>)[id]?.name ?? id;
  const niveau = (n: string) => (dict.levelsList[n as keyof typeof dict.levelsList] ?? n).split(":")[0];

  const wb = new ExcelJS.Workbook();
  wb.creator = "Institut Al-Yusr";
  wb.created = new Date();
  const ws = wb.addWorksheet("Candidats", { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = [
    { header: "Inscrit le", key: "date", width: 12, style: { numFmt: "dd/mm/yyyy" } },
    { header: "Prénom", key: "prenom", width: 16 },
    { header: "Nom", key: "nom", width: 18 },
    { header: "Genre", key: "genre", width: 8 },
    { header: "WhatsApp", key: "whatsapp", width: 18 },
    { header: "E-mail", key: "email", width: 26 },
    { header: "Pays", key: "pays", width: 14 },
    { header: "Ville", key: "ville", width: 14 },
    { header: "Zone", key: "zone", width: 13 },
    { header: "Formations", key: "formations", width: 32 },
    { header: "Créneaux souhaités", key: "creneaux", width: 32 },
    { header: "Niveau déclaré", key: "niveau", width: 22 },
    { header: "Statut", key: "statut", width: 12 },
    { header: "Test : score QCM", key: "score", width: 14 },
    { header: "Test : essais", key: "essais", width: 11 },
    { header: "Ne lit pas encore", key: "sansLecture", width: 15 },
    { header: "Cohortes", key: "cohortes", width: 30 },
    { header: "Notes internes", key: "notes", width: 40 },
    { header: "Message du candidat", key: "message", width: 40 },
    { header: "Modifié par", key: "majPar", width: 16 },
    { header: "Modifié le", key: "majLe", width: 16, style: { numFmt: "dd/mm/yyyy hh:mm" } },
  ];

  for (const r of lignes) {
    const ev = r.evaluations.toSorted((a, b) => b.created_at.localeCompare(a.created_at))[0];
    ws.addRow({
      date: new Date(r.created_at),
      prenom: r.prenom,
      nom: r.nom,
      genre: r.genre === "F" ? "Femme" : "Homme",
      whatsapp: r.whatsapp,
      email: r.email ?? "",
      pays: nomPays(r.pays),
      ville: r.ville ?? "",
      zone: r.zone_tarifaire === "national" ? "Sénégal" : "International",
      formations: r.formations.map(nomFormation).join(", "),
      creneaux: r.creneaux.map((c) => dict.slots[c as keyof typeof dict.slots] ?? c).join(", "),
      niveau: niveau(r.niveau_declare),
      statut: statutCandidatureLabel[r.statut],
      score: ev ? `${ev.qcm_score}/${ev.qcm_total}` : "",
      essais: r.evaluations.length || "",
      sansLecture: ev?.sans_lecture ? "Oui" : "",
      cohortes: r.cohorte_membres.map((m) => cohorteNom.get(m.cohorte_id) ?? "").filter(Boolean).join(", "),
      notes: r.notes_internes ?? "",
      message: r.message ?? "",
      majPar: r.maj_par ?? "",
      majLe: r.maj_le ? new Date(r.maj_le) : "",
    });
  }

  // En-tête aux couleurs de l'Institut, filtres Excel sur chaque colonne, texte long renvoyé à la ligne.
  const entete = ws.getRow(1);
  entete.font = { bold: true, color: { argb: "FFF6F1E5" } };
  entete.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF153F34" } };
  entete.alignment = { vertical: "middle" };
  entete.height = 22;
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: ws.columns.length } };
  for (const k of ["notes", "message", "formations", "creneaux"]) ws.getColumn(k).alignment = { wrapText: true, vertical: "top" };

  const buffer = await wb.xlsx.writeBuffer();
  const jour = new Date().toISOString().slice(0, 10);
  return new Response(buffer as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="candidats-al-yusr-${jour}.xlsx"`,
      "Cache-Control": "private, no-store",
    },
  });
}
