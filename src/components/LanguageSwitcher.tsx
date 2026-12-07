"use client";

import { usePathname, useRouter } from "next/navigation";
import { localeNames, locales, type Locale } from "@/i18n/config";

export function LanguageSwitcher({ current, label }: { current: Locale; label: string }) {
  const pathname = usePathname();
  const router = useRouter();

  function change(next: Locale) {
    document.cookie = `NEXT_LOCALE=${next}; path=/; max-age=31536000; samesite=lax`;
    const parts = pathname.split("/");
    parts[1] = next;
    router.push(parts.join("/") + window.location.search);
  }

  return (
    <label className="relative">
      <span className="sr-only">{label}</span>
      <select
        value={current}
        onChange={(e) => change(e.target.value as Locale)}
        className="cursor-pointer rounded-full border border-vert/20 bg-white py-1.5 ps-3 pe-7 text-sm"
      >
        {locales.map((l) => (
          <option key={l} value={l}>
            {localeNames[l]}
          </option>
        ))}
      </select>
    </label>
  );
}
