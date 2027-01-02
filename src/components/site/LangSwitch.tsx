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

// plain は site.css の効かない、ログイン後の画面（マイページ）用の見た目
export default function LangSwitch({ lang, plain = false }: { lang: Lang; plain?: boolean }) {
  const router = useRouter();

  function handleSelect(next: Lang) {
    if (next === lang) return;
    saveLang(next);
    router.refresh();
  }

  return (
    <div className={plain ? "flex items-center -my-3 -mr-3" : "lang"} role="group" aria-label="言語 / Language">
      {OPTIONS.map((o) => (
        <button
          key={o.lang}
          type="button"
          lang={o.lang}
          aria-label={o.name}
          aria-pressed={o.lang === lang}
          onClick={() => handleSelect(o.lang)}
          className={plain ? `relative px-3 py-3 not-first:before:absolute not-first:before:left-0 not-first:before:top-1/2 not-first:before:h-3 not-first:before:w-px not-first:before:-translate-y-1/2 not-first:before:bg-base-300 font-outfit text-xs tracking-wide transition ${o.lang === lang ? "text-ink-700 font-semibold" : "text-ink-400 hover:text-ink-700"}` : undefined}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
