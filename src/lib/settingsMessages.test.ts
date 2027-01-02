import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hasSettingsTranslation, translateSettingsMessage } from "./settingsMessages";
import { NICKNAME_MAX_LENGTH, validateNickname } from "./nameValidation";

const JAPANESE = /[\u3040-\u30ff\u4e00-\u9fff]/;

// 文言の出どころ。ここにある日本語の文字列は、すべて英訳がなければならない
const SOURCES = [
  "src/lib/passwordPolicy.ts",
  "src/lib/squareErrors.ts",
  "src/lib/useSquareCard.ts",
  "src/app/api/account/email/route.ts",
  "src/app/api/account/delete/route.ts",
  "src/app/api/profile/nickname/route.ts",
  "src/app/api/payment-methods/square/route.ts",
];

function japaneseStrings(source: string): string[] {
  const code = source.replace(/^\s*\/\/.*$/gm, "");
  return [...code.matchAll(/"([^"\n]*)"/g)].map((m) => m[1]).filter((s) => JAPANESE.test(s));
}

function missing(strings: string[]): string[] {
  return strings.filter((s) => !hasSettingsTranslation(s));
}

describe("translateSettingsMessage", () => {
  it.each(SOURCES)("%s の文言に英訳がある", (path) => {
    const strings = japaneseStrings(readFileSync(path, "utf8"));
    expect(strings.length).toBeGreaterThan(0);
    expect(missing(strings)).toEqual([]);
  });

  it("パスワード変更の失敗の文言に英訳がある（新規登録用は除く）", () => {
    const source = readFileSync("src/lib/passwordUpdateError.ts", "utf8");
    const withoutSignUp = source.replace(/export function signUpErrorMessage[\s\S]*?\n\}/, "");
    const strings = japaneseStrings(withoutSignUp);
    expect(strings.length).toBeGreaterThan(0);
    expect(missing(strings)).toEqual([]);
  });

  it("設定メニュー自身が出すエラーに英訳がある", () => {
    const source = readFileSync("src/components/SettingsMenu.tsx", "utf8");
    const errors = [...source.matchAll(/(?:set\w*Error\(|\?\? |: |new Error\(json\.error \?\? )"([^"\n]*)"\)/g)].map((m) => m[1]);
    expect(errors.length).toBeGreaterThan(5);
    expect(missing(errors.filter((s) => JAPANESE.test(s)))).toEqual([]);
  });

  it("ニックネームの入力チェックの文言に英訳がある", () => {
    for (const input of ["", "あ".repeat(NICKNAME_MAX_LENGTH + 1), "mai."]) {
      const result = validateNickname(input);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(missing([result.error])).toEqual([]);
    }
  });

  it("日本語では元の文言のまま、英語では訳し、訳が無ければ日本語を出さない", () => {
    expect(translateSettingsMessage("ja", "未入力項目があります")).toBe("未入力項目があります");
    expect(translateSettingsMessage("en", "未入力項目があります")).toBe("Please fill in all fields.");
    expect(JAPANESE.test(translateSettingsMessage("en", "未知のエラー"))).toBe(false);
  });
});
