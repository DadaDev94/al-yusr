"use server";

import reference from "@/i18n/dictionaries/fr.json";
import { EVALUATIONS_BUCKET, supabaseAdmin } from "@/lib/supabase";

export type EvaluationState =
  | { status: "idle" }
  | { status: "error"; error: "invalid" | "server" }
  | { status: "success"; demo: boolean };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_AUDIO_BYTES = 4 * 1024 * 1024;

export async function submitEvaluation(_prev: EvaluationState, fd: FormData): Promise<EvaluationState> {
  const candidatureId = String(fd.get("c") ?? "");
  if (!UUID.test(candidatureId)) return { status: "error", error: "invalid" };

  const sansLecture = fd.get("sans_lecture") === "on";
  const audio = fd.get("audio");
  const hasAudio = audio instanceof File && audio.size > 0;
  if (!sansLecture && !hasAudio) return { status: "error", error: "invalid" };
  if (hasAudio && audio.size > MAX_AUDIO_BYTES) return { status: "error", error: "invalid" };

  // Les bonnes réponses restent côté serveur (même ordre dans les trois langues).
  const questions = reference.evaluation.questions;
  const reponses = questions.map((_, i) => {
    const raw = Number(fd.get(`q${i}`));
    return Number.isInteger(raw) ? raw : -1; // -1 = « je ne sais pas »
  });
  const score = reponses.filter((r, i) => r === questions[i].answer).length;

  const db = supabaseAdmin();
  if (!db) {
    console.info("[démo] test non enregistré :", { candidatureId, sansLecture, audio: hasAudio ? audio.size : 0, score });
    return { status: "success", demo: true };
  }

  const { data: candidature } = await db.from("candidatures").select("id").eq("id", candidatureId).maybeSingle();
  if (!candidature) return { status: "error", error: "invalid" };

  let audioPath: string | null = null;
  if (hasAudio) {
    const ext = audio.type.includes("mp4") ? "m4a" : audio.type.includes("ogg") ? "ogg" : "webm";
    audioPath = `${candidatureId}/${Date.now()}.${ext}`;
    const { error } = await db.storage
      .from(EVALUATIONS_BUCKET)
      .upload(audioPath, audio, { contentType: audio.type || "audio/webm", upsert: false });
    if (error) {
      console.error("Échec de l'envoi audio", error);
      return { status: "error", error: "server" };
    }
  }

  const { error } = await db.from("evaluations").insert({
    candidature_id: candidatureId,
    audio_path: audioPath,
    sans_lecture: sansLecture,
    qcm_reponses: reponses,
    qcm_score: score,
    qcm_total: questions.length,
  });
  if (error) {
    console.error("Échec d'enregistrement de l'évaluation", error);
    return { status: "error", error: "server" };
  }

  await db.from("candidatures").update({ statut: "evalue" }).eq("id", candidatureId).in("statut", ["nouveau", "qualifie"]);
  return { status: "success", demo: false };
}
