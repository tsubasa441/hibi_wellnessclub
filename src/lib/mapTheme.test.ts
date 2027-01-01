import { describe, expect, it } from "vitest";
import { getMapTheme } from "./mapTheme";

const at = (jst: string) => getMapTheme(new Date(`${jst}+09:00`));

describe("getMapTheme", () => {
  it("日本時間の月曜 0:00 に切り替わる", () => {
    expect(at("2026-12-28T00:00:00")).toBe("night");
    expect(at("2027-01-03T23:59:59")).toBe("night");
    expect(at("2027-01-04T00:00:00")).toBe("day");
    expect(at("2027-01-10T23:59:59")).toBe("day");
    expect(at("2027-01-11T00:00:00")).toBe("night");
  });

  it("年をまたいでも1週間ごとに入れ替わる", () => {
    const first = Date.parse("2027-12-06T12:00:00+09:00");
    const themes = Array.from({ length: 8 }, (_, i) => getMapTheme(new Date(first + i * 7 * 86400000)));
    themes.slice(1).forEach((theme, i) => expect(theme).not.toBe(themes[i]));
  });
});
