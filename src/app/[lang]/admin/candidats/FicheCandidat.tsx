import { Calendar, Clock, GraduationCap, Layers, Mail, MapPin, Phone, Save } from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";
import { requiresEvaluation, type FormationId } from "@/lib/catalog";
import { statutCandidatureLabel, statutsCandidature } from "@/lib/admin";
import { SITE_URL } from "@/lib/site";
import { whatsappLink } from "@/lib/whatsapp";
import { IconWhatsApp } from "@/components/icons";
import { MenuActions, type ActionMenu } from "@/components/admin/MenuActions";
import { BadgeStatut } from "@/components/admin/ui";
import { ActionForm } from "../ActionForm";
import { updateCandidature } from "../actions";
import type { Candidature, Cohorte } from "../donnees";
import { jour, nomPays } from "../format";

// Fiche complète d'un candidat (identité, contact, parcours, suivi) : page « Fiche candidat ».

/** Petit titre de groupe d'informations dans une fiche candidat. */
function Groupe({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0">
      <h3 className="mb-2.5 text-[11px] font-semibold tracking-[0.12em] text-vert-texte/50 uppercase">{titre}</h3>
      <div className="space-y-2 text-sm">{children}</div>
    </section>
  );
}

function Ligne({ icone: Icone, children }: { icone: typeof Phone; children: React.ReactNode }) {
  return (
    <p className="flex min-w-0 items-start gap-2">
      <Icone className="mt-0.5 h-4 w-4 shrink-0 text-vert-texte/40" aria-hidden />
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
}


export function FicheCandidat({
  r,
  dict,
  cohorteById,
  signed,
  nomFormation,
}: {
  r: Candidature;
  dict: Dictionary;
  cohorteById: Map<string, Cohorte>;
  signed: Map<string, string>;
  nomFormation: (f: string) => string;
}) {
  // Le test peut être repassé : on montre le plus récent.
  const ev = r.evaluations.toSorted((a, b) => b.created_at.localeCompare(a.created_at))[0];
  const wa = whatsappLink(`Assalamu alaykum ${r.prenom}, ici l'Institut Al-Yusr.`, r.whatsapp);
  const lienTest = r.formations.some((f) => requiresEvaluation.includes(f as FormationId))
    ? whatsappLink(messageTest(r.prenom, r.locale, r.id), r.whatsapp)
    : null;
  const sesCohortes = r.cohorte_membres.map((m) => cohorteById.get(m.cohorte_id)).filter((c): c is Cohorte => !!c);
  const niveau = (dict.levelsList[r.niveau_declare as keyof typeof dict.levelsList] ?? r.niveau_declare).split(":")[0];
  const initiales = `${r.prenom[0] ?? ""}${r.nom[0] ?? ""}`.toUpperCase();

  const actions: ActionMenu[] = [
    ...(r.email ? [{ label: "Envoyer un e-mail", icone: "mail", href: `mailto:${r.email}` } as ActionMenu] : []),
    { label: "Copier le numéro", icone: "copier", copier: r.whatsapp },
    ...(lienTest ? [{ label: "Envoyer le lien du test", icone: "envoyer", href: lienTest, externe: true } as ActionMenu] : []),
  ];

  return (
    <article className="bo-carte">
      {/* Identité */}
      <div className="flex items-start gap-3 border-b border-bord p-4 sm:gap-4 sm:p-5">
        <span aria-hidden className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full bg-creme font-display text-sm font-bold text-vert sm:flex">
          {initiales}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h1 className="font-display text-lg font-bold text-vert sm:text-xl">
              {r.prenom} {r.nom}
            </h1>
            <span className="text-xs text-vert-texte/60">{r.genre === "F" ? "Femme" : "Homme"}</span>
            <BadgeStatut statut={r.statut} />
          </div>
          <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-vert-texte/70">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-vert-texte/40" aria-hidden />
              {nomPays(r.pays)}
              {r.ville && ` · ${r.ville}`}
              <span className={`bo-badge ms-1 py-0 ${r.zone_tarifaire === "national" ? "bg-vert-clair text-vert" : "bg-or-clair text-or-texte"}`}>
                {r.zone_tarifaire === "national" ? "Sénégal" : "International"}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-vert-texte/40" aria-hidden />
              Inscrit le {jour(r.created_at)}
            </span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {wa && (
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              title="Contacter sur WhatsApp"
              aria-label={`Contacter ${r.prenom} ${r.nom} sur WhatsApp`}
              className="bo-btn-icone text-[#128C7E] hover:bg-[#128C7E]/10 hover:text-[#0b6b5f]"
            >
              <IconWhatsApp className="h-5 w-5" />
            </a>
          )}
          <MenuActions actions={actions} label={`Plus d'actions pour ${r.prenom} ${r.nom}`} />
        </div>
      </div>

      <div className="grid gap-6 p-4 sm:p-5 lg:grid-cols-[1fr_1.15fr_1.25fr]">
        <Groupe titre="Contact">
          <Ligne icone={Phone}>
            <span dir="ltr">{r.whatsapp}</span>
          </Ligne>
          {r.email ? (
            <Ligne icone={Mail}>
              <a href={`mailto:${r.email}`} className="hover:underline">
                {r.email}
              </a>
            </Ligne>
          ) : (
            <Ligne icone={Mail}>
              <span className="text-vert-texte/40">Pas d&apos;e-mail</span>
            </Ligne>
          )}
          {r.message && <blockquote className="rounded-lg border-s-2 border-or bg-creme/60 px-3 py-2 text-xs italic text-vert-texte/80">« {r.message} »</blockquote>}
        </Groupe>

        <Groupe titre="Parcours">
          <div className="flex flex-wrap gap-1.5">
            {r.formations.map((f) => (
              <span key={f} className="bo-badge bg-vert-clair font-medium text-vert">
                {nomFormation(f)}
              </span>
            ))}
          </div>
          <Ligne icone={Clock}>
            <span className="text-vert-texte/80">{r.creneaux.map((c) => dict.slots[c as keyof typeof dict.slots] ?? c).join(" · ")}</span>
          </Ligne>
          <Ligne icone={GraduationCap}>
            <span>
              <span className="text-vert-texte/60">Niveau déclaré : </span>
              {niveau}
            </span>
          </Ligne>
          <div className="rounded-lg border border-bord bg-creme/40 p-3">
            {!ev ? (
              <p className="text-xs text-vert-texte/60">Test à passer</p>
            ) : (
              <div className="space-y-2">
                <p className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="bo-badge bg-white font-bold text-vert ring-1 ring-bord">
                    QCM {ev.qcm_score}/{ev.qcm_total}
                  </span>
                  {ev.sans_lecture && <span className="text-vert-texte/70">Ne lit pas encore</span>}
                  {r.evaluations.length > 1 && <span className="text-vert-texte/50">{r.evaluations.length} essais, le dernier affiché</span>}
                </p>
                {ev.audio_path && signed.get(ev.audio_path) && (
                  <audio controls preload="none" src={signed.get(ev.audio_path)} className="h-9 w-full max-w-72" aria-label={`Enregistrement de ${r.prenom} ${r.nom}`} />
                )}
              </div>
            )}
          </div>
        </Groupe>

        <Groupe titre="Suivi">
          {sesCohortes.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <Layers className="h-4 w-4 text-vert-texte/40" aria-hidden />
              {sesCohortes.map((c) => (
                <span key={c.id} className="bo-badge bg-or-clair font-medium text-or-texte">
                  {c.nom}
                </span>
              ))}
            </div>
          )}
          <ActionForm action={updateCandidature} submit="Enregistrer" icone={<Save className="h-4 w-4" aria-hidden />} className="space-y-2.5">
            <input type="hidden" name="id" value={r.id} />
            <label className="block">
              <span className="bo-label">Statut du suivi</span>
              <select name="statut" defaultValue={r.statut} className="bo-champ">
                {statutsCandidature.map((s) => (
                  <option key={s} value={s}>
                    {statutCandidatureLabel[s]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="bo-label">Notes internes</span>
              <textarea
                name="notes_internes"
                defaultValue={r.notes_internes ?? ""}
                rows={2}
                maxLength={2000}
                placeholder="Appel, paiement, remarque…"
                className="bo-champ"
              />
            </label>
          </ActionForm>
          {r.maj_par && (
            <p className="text-xs text-vert-texte/50">
              Modifié par {r.maj_par}
              {r.maj_le && <> le {new Date(r.maj_le).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</>}
            </p>
          )}
        </Groupe>
      </div>
    </article>
  );
}

/** Message WhatsApp à l'élève avec le lien de son test de niveau, dans la langue choisie à la pré-inscription. */
export function messageTest(prenom: string, locale: string, id: string): string {
  const lang = locale === "en" || locale === "ar" ? locale : "fr";
  const lien = `${SITE_URL}/${lang}/evaluation?c=${id}`;
  const textes = {
    fr: `Assalamu alaykum ${prenom}, ici l'Institut Al-Yusr. Voici le lien de votre test de niveau (environ 10 minutes) :`,
    en: `Assalamu alaykum ${prenom}, this is the Al-Yusr Institute. Here is the link to your placement test (about 10 minutes):`,
    ar: `السلام عليكم ${prenom}، معكم معهد اليسر. هذا رابط اختبار المستوى (نحو عشر دقائق):`,
  };
  return `${textes[lang]}\n\n${lien}`;
}

