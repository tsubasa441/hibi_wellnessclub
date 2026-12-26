import { describe, expect, it } from "vitest";
import { formatLinkDate, validateLinkItem } from "./linkItems";

const TODAY = "2026-12-26";
const VALID = { title: "朝ヨガ", url: "https://forms.gle/abc123", eventDate: "2027-01-18", isVisible: true };

function errorOf(patch: Record<string, unknown>) {
  const r = validateLinkItem({ ...VALID, ...patch }, TODAY);
  return r.ok ? null : r.error;
}

describe("validateLinkItem", () => {
  it("正しい入力を保存用の形にする", () => {
    expect(validateLinkItem({ ...VALID, title: " 朝ヨガ " }, TODAY)).toEqual({
      ok: true,
      values: { title: "朝ヨガ", url: "https://forms.gle/abc123", event_date: "2027-01-18", is_visible: true },
    });
  });

  it("開催日は空でもよく、当日も受け付ける", () => {
    expect(validateLinkItem({ ...VALID, eventDate: "" }, TODAY)).toMatchObject({ ok: true, values: { event_date: null } });
    expect(errorOf({ eventDate: TODAY })).toBeNull();
  });

  it("過ぎた日付・存在しない日付は拒否する", () => {
    expect(errorOf({ eventDate: "2026-12-25" })).toContain("今日以降");
    expect(errorOf({ eventDate: "2027-02-30" })).toContain("正しく");
  });

  it("タイトルの未入力・51文字以上は拒否する", () => {
    expect(errorOf({ title: "  " })).toContain("タイトル");
    expect(errorOf({ title: "あ".repeat(50) })).toBeNull();
    expect(errorOf({ title: "あ".repeat(51) })).toContain("50文字");
  });

  it("https 以外のURLは拒否する", () => {
    for (const url of ["", "forms.gle/abc", "http://example.com", "javascript:alert(1)"]) {
      expect(errorOf({ url })).toContain("URL");
    }
  });

  it("Googleフォームの編集用URLは拒否し、回答用URLは受け付ける", () => {
    expect(errorOf({ url: "https://docs.google.com/forms/d/abc/edit" })).toContain("編集用");
    expect(errorOf({ url: "https://docs.google.com/forms/u/0/d/abc/edit?pli=1" })).toContain("編集用");
    expect(errorOf({ url: "https://docs.google.com/forms/d/e/abc/viewform?usp=header" })).toBeNull();
  });

  it("本文が無くてもエラーを返す", () => {
    expect(validateLinkItem(null, TODAY).ok).toBe(false);
  });
});

describe("formatLinkDate", () => {
  it("月/日(曜日)にする", () => {
    expect(formatLinkDate("2027-01-18")).toBe("1/18(月)");
  });
});
