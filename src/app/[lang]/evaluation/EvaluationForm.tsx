"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { CLE_CANDIDATURE } from "@/lib/evaluation";
import { submitEvaluation, type EvaluationState } from "./actions";

type Question = { q: string; options: string[] };
type Props = {
  candidatureId: string;
  t: Omit<Dictionary["evaluation"], "questions">;
  questions: Question[];
  demoText: string;
  serverError: string;
};

const MAX_SECONDS = 180;

function pickMimeType() {
  const candidates = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus", "audio/webm"];
  return candidates.find((m) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m));
}

/** Le test peut être repassé autant de fois que nécessaire : chaque essai repart d'un formulaire vide. */
export function EvaluationForm(props: Props) {
  const [essai, setEssai] = useState(0);

  // Lien ouvert depuis WhatsApp : on garde la pré-inscription sur l'appareil pour le menu « Test de niveau ».
  useEffect(() => {
    try {
      localStorage.setItem(CLE_CANDIDATURE, props.candidatureId);
    } catch {}
  }, [props.candidatureId]);

  return <Essai key={essai} {...props} repasser={() => setEssai((n) => n + 1)} />;
}

function Essai({ candidatureId, t, questions, demoText, serverError, repasser }: Props & { repasser: () => void }) {
  const [state, action, pending] = useActionState<EvaluationState, FormData>(submitEvaluation, { status: "idle" });
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [audio, setAudio] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [micError, setMicError] = useState(false);
  const [sansLecture, setSansLecture] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current);
    recorder.current?.stream.getTracks().forEach((tr) => tr.stop());
  }, []);

  useEffect(() => () => { if (audioUrl) URL.revokeObjectURL(audioUrl); }, [audioUrl]);

  async function start() {
    setMicError(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = pickMimeType();
      const rec = new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), audioBitsPerSecond: 48000 });
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
        setAudio(blob);
        setAudioUrl(URL.createObjectURL(blob));
      };
      rec.start();
      recorder.current = rec;
      setRecording(true);
      setSeconds(0);
      timer.current = setInterval(() => {
        setSeconds((s) => {
          if (s + 1 >= MAX_SECONDS) stop();
          return s + 1;
        });
      }, 1000);
    } catch {
      setMicError(true);
    }
  }

  function stop() {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    if (recorder.current?.state === "recording") recorder.current.stop();
    setRecording(false);
  }

  function reset() {
    setAudio(null);
    setAudioUrl(null);
    setSeconds(0);
  }

  function submit(fd: FormData) {
    if (audio) fd.set("audio", new File([audio], "lecture", { type: audio.type }));
    action(fd);
  }

  if (state.status === "success") {
    return (
      <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
        <span className="losange text-3xl text-or" />
        <h2 className="mt-4 font-display text-2xl font-bold text-vert">{t.successTitle}</h2>
        <p className="mt-3">{t.successText}</p>
        {state.demo && <p className="mx-auto mt-4 max-w-md rounded-lg bg-or/20 p-3 text-sm">{demoText}</p>}
        <p className="mx-auto mt-6 max-w-md text-sm opacity-75">{t.retakeText}</p>
        <button
          type="button"
          onClick={() => {
            repasser();
            window.scrollTo({ top: 0 });
          }}
          className="mt-3 text-sm font-semibold text-vert underline"
        >
          {t.retake}
        </button>
      </div>
    );
  }

  const canSubmit = !recording && (sansLecture || audio !== null);
  const mmss = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

  return (
    <form action={submit} className="space-y-6">
      <input type="hidden" name="c" value={candidatureId} />

      {state.status === "error" && (
        <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-red-800">
          {state.error === "invalid" ? t.missing : serverError}
        </p>
      )}

      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="font-display text-xl font-bold text-vert">{t.coranTitle}</h2>
        <p className="mt-2 text-sm">{t.coranText}</p>
        <p dir="rtl" lang="ar" className="font-quran mt-5 rounded-xl bg-creme p-5 text-center text-3xl text-vert">
          {t.passage}
        </p>

        {!sansLecture && (
          <div className="mt-5 flex flex-wrap items-center gap-3">
            {!recording && !audio && (
              <button type="button" onClick={start} className="btn-primary">
                <span className="h-3 w-3 rounded-full bg-red-500" /> {t.record}
              </button>
            )}
            {recording && (
              <button type="button" onClick={stop} className="btn-gold">
                <span className="h-3 w-3 animate-pulse rounded-sm bg-red-600" /> {t.stop} · <span dir="ltr">{mmss}</span>
              </button>
            )}
            {audioUrl && !recording && (
              <>
                <audio controls src={audioUrl} className="max-w-full" />
                <button type="button" onClick={reset} className="text-sm underline">{t.again}</button>
              </>
            )}
          </div>
        )}
        {micError && <p className="mt-3 text-sm text-red-700">{t.micError}</p>}

        <label className="mt-5 flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            name="sans_lecture"
            checked={sansLecture}
            onChange={(e) => { setSansLecture(e.target.checked); if (e.target.checked) { stop(); reset(); } }}
            className="h-5 w-5 accent-vert"
          />
          {t.skip}
        </label>
      </section>

      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="font-display text-xl font-bold text-vert">{t.arabeTitle}</h2>
        <p className="mt-2 text-sm">{t.arabeText}</p>
        <ol className="mt-5 space-y-5">
          {questions.map((q, i) => (
            <li key={i}>
              <fieldset>
                <legend className="font-medium">{i + 1}. {q.q}</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {[...q.options, t.dontKnow].map((opt, j) => {
                    const value = j < q.options.length ? j : -1;
                    return (
                      <label key={j} className="cursor-pointer">
                        <input type="radio" name={`q${i}`} value={value} defaultChecked={value === -1} className="peer sr-only" />
                        <span className="inline-block rounded-full border border-vert/20 px-4 py-1.5 transition peer-checked:border-vert peer-checked:bg-vert peer-checked:text-creme peer-focus-visible:ring-2 peer-focus-visible:ring-or">
                          {opt}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            </li>
          ))}
        </ol>
      </section>

      <div className="text-center">
        <button type="submit" disabled={!canSubmit || pending} className="btn-primary min-w-64">
          {pending ? t.sending : t.submit}
        </button>
      </div>
    </form>
  );
}
