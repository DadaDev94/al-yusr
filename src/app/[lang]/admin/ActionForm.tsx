"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { Check, CircleAlert, CircleCheck, Copy, LoaderCircle, Send } from "lucide-react";
import type { ActionResult } from "@/lib/admin";

type Props = {
  action: (prev: ActionResult, fd: FormData) => Promise<ActionResult>;
  children: ReactNode;
  submit: string;
  className?: string;
  buttonClassName?: string;
  /** Message de confirmation avant l'envoi (actions irréversibles). */
  confirm?: string;
  /** Icône du bouton (élément Lucide). */
  icone?: ReactNode;
  /** Vider le formulaire après un succès (formulaires de création). Sinon, les valeurs saisies restent affichées. */
  reinitialiser?: boolean;
  /** Bouton seul, sans libellé visible (le libellé reste lu par les lecteurs d'écran et affiché au survol). */
  iconeSeule?: boolean;
};

/** Mot de passe provisoire ou lien personnel : bien visible, avec un bouton pour le copier. */
function Secret({ message, secret, partage }: { message: string; secret: string; partage?: string }) {
  const estLien = secret.startsWith("http");
  const [copie, setCopie] = useState(false);
  return (
    <div role="status" className="mt-4 basis-full rounded-xl border border-or bg-or-clair/60 p-4 text-sm text-vert-texte sm:col-span-full">
      <p className="flex items-start gap-2 font-medium">
        <CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-vert" aria-hidden />
        {message}
      </p>
      <p className="mt-2 text-xs text-vert-texte/70">{estLien ? "Lien personnel :" : "Mot de passe provisoire :"}</p>
      <div className="mt-1.5 flex flex-wrap items-center gap-2">
        <code
          dir="ltr"
          className={`min-w-0 select-all rounded-lg border border-bord bg-white px-3 py-2 font-mono font-bold text-vert ${estLien ? "break-all text-xs" : "text-lg tracking-wider"}`}
        >
          {secret}
        </code>
        <button type="button" onClick={() => navigator.clipboard?.writeText(secret).then(() => setCopie(true))} className="bo-btn-petit">
          {copie ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
          {copie ? "Copié" : "Copier"}
        </button>
        {partage && (
          <a href={partage} target="_blank" rel="noopener noreferrer" className="bo-btn-petit border-[#128C7E]/30 text-[#0b6b5f]">
            <Send className="h-3.5 w-3.5" aria-hidden />
            Envoyer sur WhatsApp
          </a>
        )}
      </div>
    </div>
  );
}

/**
 * Formulaire du back-office : envoie l'action serveur, montre le chargement puis le résultat à côté du bouton.
 * Les valeurs saisies ne sont jamais perdues en cas d'erreur.
 */
export function ActionForm({
  action,
  children,
  submit,
  className = "",
  buttonClassName = "bo-btn",
  confirm,
  icone,
  reinitialiser = false,
  iconeSeule = false,
}: Props) {
  const [state, formAction, pending] = useActionState(action, null);
  // Résultat déjà masqué (un succès disparaît après quelques secondes).
  const [masque, setMasque] = useState<ActionResult>(null);
  const visible = !!state && state !== masque;
  const form = useRef<HTMLFormElement>(null);

  // Après un succès : message affiché quelques secondes ; formulaire vidé s'il s'agit d'une création.
  useEffect(() => {
    if (!state) return;
    if (state.ok && reinitialiser) form.current?.reset();
    if (state.ok && !state.secret) {
      const t = setTimeout(() => setMasque(state), 4000);
      return () => clearTimeout(t);
    }
  }, [state, reinitialiser]);

  return (
    <form
      ref={form}
      className={className}
      onSubmit={(e) => {
        // Envoi manuel : React ne vide pas le formulaire, la saisie est conservée même en cas d'erreur.
        e.preventDefault();
        if (confirm && !window.confirm(confirm)) return;
        const fd = new FormData(e.currentTarget);
        startTransition(() => formAction(fd));
      }}
    >
      {children}
      <span className="inline-flex flex-wrap items-center gap-2">
        <button
          type="submit"
          disabled={pending}
          aria-busy={pending}
          className={buttonClassName}
          title={iconeSeule ? submit : undefined}
          aria-label={iconeSeule ? submit : undefined}
        >
          {pending ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : icone}
          {!iconeSeule && submit}
        </button>
        <span role="status" aria-live="polite" className="inline-flex">
          {state && visible && !pending && !state.secret && (
            <span className={`inline-flex items-center gap-1 text-xs font-medium ${state.ok ? "text-vert" : "text-red-700"}`}>
              {state.ok ? <CircleCheck className="h-3.5 w-3.5" aria-hidden /> : <CircleAlert className="h-3.5 w-3.5" aria-hidden />}
              {state.message}
            </span>
          )}
        </span>
      </span>
      {state?.secret && !pending && <Secret message={state.message} secret={state.secret} partage={state.partage} />}
    </form>
  );
}
