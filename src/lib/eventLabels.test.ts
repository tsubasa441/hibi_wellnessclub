import { describe, expect, it } from "vitest";
import { eventTypeLabel, formatEventDate, formatEventDateShort, monthName } from "./eventLabels";

// 日本時間 2027-01-07（木）0:30。UTC では前日になる時刻で、日本時間の日付になることを確かめる
const ISO = "2027-01-06T15:30:00Z";

describe("eventLabels", () => {
  it("日付を日本時間で、言語に合わせて書く", () => {
    expect(formatEventDate("ja", ISO)).toBe("2027/01/07（木）");
    expect(formatEventDate("ja", ISO, "half")).toBe("2027/01/07(木)");
    expect(formatEventDate("en", ISO)).toBe("Thu, Jan 7, 2027");
    expect(formatEventDateShort("ja", ISO)).toBe("1月7日（木）");
    expect(formatEventDateShort("en", ISO)).toBe("Thu, Jan 7");
  });

  it("種別名と月名", () => {
    expect(eventTypeLabel("ja", "yoga")).toBe("ヨガ");
    expect(eventTypeLabel("en", "yoga")).toBe("Yoga");
    expect(eventTypeLabel("en", "unknown")).toBe("unknown");
    expect(monthName(1)).toBe("January");
  });
});
