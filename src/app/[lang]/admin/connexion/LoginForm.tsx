"use client";

import { useActionState } from "react";
import { connexion } from "../session-actions";

export function LoginForm({ lang, suite }: { lang: string; suite: string }) {
  const [state, action, pending] = useActionState(connexion, null);
  return (
    <form action={action} className="mt-6 space-y-4">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="suite" value={suite} />
      {state && !state.ok && (
        <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">
          {state.message}
        </p>
      )}
      <label className="block">
        <span className="text-sm font-medium">E-mail</span>
        <input name="email" type="email" required autoComplete="username" dir="ltr" className="input mt-1" />
      </label>
      <label className="block">
        <span className="text-sm font-medium">Mot de passe</span>
        <input name="password" type="password" required autoComplete="current-password" dir="ltr" className="input mt-1" />
      </label>
      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending ? "Connexion…" : "Se connecter"}
      </button>
      <p className="text-xs text-vert-texte/70">Mot de passe oublié ? Demandez à un administrateur de le réinitialiser.</p>
    </form>
  );
}
