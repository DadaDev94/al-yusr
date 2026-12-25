"use client";

import { useActionState } from "react";
import { CircleAlert, LoaderCircle, LogIn } from "lucide-react";
import { connexion } from "../session-actions";

export function LoginForm({ lang, suite }: { lang: string; suite: string }) {
  const [state, action, pending] = useActionState(connexion, null);
  return (
    <form action={action} className="mt-6 space-y-4">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="suite" value={suite} />
      {state && !state.ok && (
        <p role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          {state.message}
        </p>
      )}
      <label className="block">
        <span className="bo-label">E-mail</span>
        <input name="email" type="email" required autoComplete="username" dir="ltr" className="bo-champ h-11" />
      </label>
      <label className="block">
        <span className="bo-label">Mot de passe</span>
        <input name="password" type="password" required autoComplete="current-password" dir="ltr" className="bo-champ h-11" />
      </label>
      <button type="submit" disabled={pending} aria-busy={pending} className="bo-btn h-11 w-full">
        {pending ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : <LogIn className="h-4 w-4 rtl:-scale-x-100" aria-hidden />}
        {pending ? "Connexion…" : "Se connecter"}
      </button>
      <p className="text-xs text-vert-texte/60">Mot de passe oublié ? Demandez à un administrateur de le réinitialiser.</p>
    </form>
  );
}
