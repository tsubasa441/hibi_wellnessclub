import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EVENT_TYPES } from "./eventValidation";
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

  // 種別を増やしたときの反映漏れを見つけるため
  it.each([...EVENT_TYPES])("種別 %s が、表示名・アイコン・バッジ・管理画面・メールのすべてにある", (type) => {
    expect(eventTypeLabel("ja", type)).not.toBe(type);
    expect(eventTypeLabel("en", type)).not.toBe(type);
    for (const path of [
      "src/components/EventTypeIcon.tsx",
      "src/app/admin/events/EventForm.tsx",
      "src/app/admin/events/page.tsx",
      "src/lib/email.ts",
    ]) {
      expect(readFileSync(path, "utf8"), path).toMatch(new RegExp(`\\b${type}\\b`));
    }
    for (const path of ["src/lib/badges.ts", "src/app/impact/page.tsx"]) {
      expect(readFileSync(path, "utf8"), path).toContain(`monthly_first_${type}`);
    }
  });

  it("種別名と月名", () => {
    expect(eventTypeLabel("ja", "yoga")).toBe("ヨガ");
    expect(eventTypeLabel("en", "yoga")).toBe("Yoga");
    expect(eventTypeLabel("en", "unknown")).toBe("unknown");
    expect(monthName(1)).toBe("January");
  });
});
