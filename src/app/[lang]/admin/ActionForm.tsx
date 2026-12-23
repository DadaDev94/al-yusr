"use client";

import { useActionState, type ReactNode } from "react";
import type { ActionResult } from "@/lib/admin";

type Props = {
  action: (prev: ActionResult, fd: FormData) => Promise<ActionResult>;
  children: ReactNode;
  submit: string;
  className?: string;
  buttonClassName?: string;
  confirm?: string;
};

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
        {state && !pending && (
          <span role="status" className={`text-xs ${state.ok ? "text-vert" : "text-red-700"}`}>
            {state.message}
          </span>
        )}
      </span>
    </form>
  );
}
