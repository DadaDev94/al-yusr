"use client";

import { useActionState, useState, type ReactNode } from "react";
import type { ActionResult } from "@/lib/admin";

type Props = {
  action: (prev: ActionResult, fd: FormData) => Promise<ActionResult>;
  children: ReactNode;
  submit: string;
  className?: string;
  buttonClassName?: string;
  confirm?: string;
};

/** Mot de passe provisoire : bien visible, avec un bouton pour le copier. */
function Secret({ message, secret }: { message: string; secret: string }) {
  const [copie, setCopie] = useState(false);
  return (
    <div role="status" className="mt-4 basis-full rounded-xl border-2 border-or bg-or-clair p-4 text-sm text-vert-texte sm:col-span-full">
      <p>{message}</p>
      <p className="mt-3 flex flex-wrap items-center gap-3">
        <span className="text-xs">Mot de passe provisoire :</span>
        <code dir="ltr" className="select-all rounded-lg bg-white px-3 py-1.5 font-mono text-lg font-bold tracking-wider text-vert">{secret}</code>
        <button
          type="button"
          onClick={() => navigator.clipboard?.writeText(secret).then(() => setCopie(true))}
          className="rounded-full border border-vert/30 bg-white px-3 py-1 text-xs font-semibold text-vert hover:bg-vert/5"
        >
          {copie ? "Copié ✓" : "Copier"}
        </button>
      </p>
    </div>
  );
}

/** Formulaire du back-office : envoie l'action serveur et affiche son résultat à côté du bouton. */
export function ActionForm({ action, children, submit, className = "", buttonClassName = "inline-flex items-center rounded-full bg-vert px-4 py-1.5 text-sm font-semibold text-creme transition hover:bg-vert-texte disabled:opacity-60", confirm }: Props) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form
      action={formAction}
      className={className}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {children}
      <span className="inline-flex items-center gap-2">
        <button type="submit" disabled={pending} className={buttonClassName}>
          {pending ? "…" : submit}
        </button>
        {state && !pending && !state.secret && (
          <span role="status" className={`text-xs ${state.ok ? "text-vert" : "text-red-700"}`}>
            {state.message}
          </span>
        )}
      </span>
      {state?.secret && !pending && <Secret message={state.message} secret={state.secret} />}
    </form>
  );
}
