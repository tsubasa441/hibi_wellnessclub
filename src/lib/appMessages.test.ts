import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hasTranslation, translateMessage } from "./appMessages";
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
  "src/app/api/payments/square/route.ts",
  "src/app/api/payments/paypay/route.ts",
  "src/app/api/bookings/[id]/cancel/route.ts",
  "src/app/api/bookings/[id]/checkin/route.ts",
  "src/app/api/events/[id]/waitlist/route.ts",
  "src/app/api/support/messages/route.ts",
  "src/lib/support.ts",
];

// 画面に出ない文字列（メールの宛名・決済会社に渡す返金理由）
const NOT_SHOWN = new Set(["ゲスト", "ユーザー", "お客様都合によるキャンセル", "予約作成失敗による自動返金"]);

function japaneseStrings(source: string): string[] {
  const code = source.replace(/^\s*\/\/.*$/gm, "");
  // テンプレート文字列の ${...} は、数にも項目名にも当てはまる「1」に置き換えて調べる
  return [...code.matchAll(/(["`])((?:(?!\1)[^\n])*)\1/g)]
    .map((m) => m[2].replace(/\$\{[^}]*\}/g, "1"))
    .filter((s) => JAPANESE.test(s) && !NOT_SHOWN.has(s));
}

function missing(strings: string[]): string[] {
  return strings.filter((s) => !hasTranslation(s));
}

describe("translateMessage", () => {
  it.each(SOURCES)("%s の文言に英訳がある", (path) => {
    const strings = japaneseStrings(readFileSync(path, "utf8"));
    expect(strings.length).toBeGreaterThan(0);
    expect(missing(strings)).toEqual([]);
  });

  it("選択項目の検証の文言に英訳がある（管理画面用は除く）", () => {
    const source = readFileSync("src/lib/eventValidation.ts", "utf8");
    const strings = japaneseStrings(source.slice(source.indexOf("export function buildOptionSelections")));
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

  it.each([
    "src/components/SettingsMenu.tsx",
    "src/components/SupportChat.tsx",
    "src/app/home/CancelButton.tsx",
    "src/app/bookings/CheckInButton.tsx",
    "src/app/events/[id]/BookingButton.tsx",
    "src/app/events/[id]/checkout/CheckoutForm.tsx",
  ])("%s 自身が出すエラーに英訳がある", (path) => {
    const source = readFileSync(path, "utf8");
    const errors = [...source.matchAll(/(?:set\w*Error\(|\?\? |: |new Error\(json\.error \?\? )"([^"\n]*)"\)/g)].map((m) => m[1]);
    expect(errors.length).toBeGreaterThan(0);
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
    expect(translateMessage("ja", "未入力項目があります")).toBe("未入力項目があります");
    expect(translateMessage("en", "未入力項目があります")).toBe("Please fill in all fields.");
    expect(JAPANESE.test(translateMessage("en", "未知のエラー"))).toBe(false);
  });
});
