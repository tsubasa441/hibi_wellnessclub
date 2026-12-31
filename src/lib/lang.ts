export type Lang = "ja" | "en";

export const LANG_COOKIE = "hibi_lang";

export function parseLang(value: string | undefined): Lang {
  return value === "en" ? "en" : "ja";
}

// t("日本語", "English") のように、訳を同じ場所に並べて書くためのもの
export function pickText(lang: Lang) {
  return function t<J, E>(ja: J, en: E): J | E {
    return lang === "en" ? en : ja;
  };
}
