"use client";

import { useRouter } from "next/navigation";
import { LANG_COOKIE, type Lang } from "@/lib/lang";

const OPTIONS: { lang: Lang; label: string; name: string }[] = [
  { lang: "ja", label: "JA", name: "JA 日本語" },
  { lang: "en", label: "EN", name: "EN English" },
];
const ONE_YEAR = 60 * 60 * 24 * 365;

function saveLang(lang: Lang) {
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
}

export default function LangSwitch({ lang }: { lang: Lang }) {
  const router = useRouter();

  function handleSelect(next: Lang) {
    if (next === lang) return;
    saveLang(next);
    router.refresh();
  }

  return (
    <div className="lang" role="group" aria-label="言語 / Language">
      {OPTIONS.map((o) => (
        <button key={o.lang} type="button" lang={o.lang} aria-label={o.name} aria-pressed={o.lang === lang} onClick={() => handleSelect(o.lang)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
