import { describe, expect, it } from "vitest";
import { parseLang, pickText } from "./lang";

describe("parseLang", () => {
  it("en のときだけ英語にする", () => {
    expect(parseLang("en")).toBe("en");
  });

  it("未設定・想定外の値は日本語にする", () => {
    expect(parseLang(undefined)).toBe("ja");
    expect(parseLang("")).toBe("ja");
    expect(parseLang("fr")).toBe("ja");
  });
});

describe("pickText", () => {
  it("選んだ言語の文章を返す", () => {
    expect(pickText("ja")("予定", "Schedule")).toBe("予定");
    expect(pickText("en")("予定", "Schedule")).toBe("Schedule");
  });
});
