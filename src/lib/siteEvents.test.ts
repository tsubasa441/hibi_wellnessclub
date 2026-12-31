import { describe, expect, it } from "vitest";
import { formatEventDay, formatEventTime, getSchedule, isOnMap, type EventRow } from "./siteEvents";

const row = (id: string, start: string, over: Partial<EventRow> = {}): EventRow => ({
  id,
  title: id,
  start_at: new Date(`${start}+09:00`).toISOString(),
  end_at: new Date(new Date(`${start}+09:00`).getTime() + 7200000).toISOString(),
  location: "CREA大名",
  map_lng: 130.392,
  map_lat: 33.585,
  ...over,
});
const at = (s: string) => new Date(`${s}+09:00`);
const names = (rows: EventRow[], now: string) => {
  const s = getSchedule(rows, at(now));
  return { next: s.next?.name ?? null, month: s.month.map((e) => e.name), isThisMonth: s.isThisMonth };
};

describe("getSchedule", () => {
  const rows = [row("jan7", "2027-01-07T19:15"), row("jan31", "2027-01-31T23:00"), row("feb1", "2027-02-01T00:30")];

  it("登録した日時・会場・位置をそのまま使う（日本時間）", () => {
    expect(getSchedule(rows, at("2027-01-01T00:00")).next).toEqual({
      id: "jan7",
      name: "jan7",
      date: "2027-01-07",
      startTime: "19:15",
      time: "19:15〜21:15",
      place: "CREA大名",
      at: [130.392, 33.585],
    });
  });

  it("前の月のうちは、次に開催がある月を出す", () => {
    expect(names(rows, "2026-12-31T12:00")).toEqual({ next: "jan7", month: ["jan7", "jan31"], isThisMonth: false });
  });

  it("始まった回は「次の開催」から外し、月の日程には残す", () => {
    expect(names(rows, "2027-01-07T19:14").next).toBe("jan7");
    expect(names(rows, "2027-01-07T19:15")).toEqual({ next: "jan31", month: ["jan7", "jan31"], isThisMonth: true });
  });

  it("その月の最後の開催日を過ぎたら、次の月に切り替わる", () => {
    expect(names(rows, "2027-01-31T23:30")).toEqual({ next: "feb1", month: ["jan7", "jan31"], isThisMonth: true });
    expect(names(rows, "2027-02-01T00:00")).toEqual({ next: "feb1", month: ["feb1"], isThisMonth: true });
  });

  it("これからのイベントが無ければ、終わった月を出し続けない", () => {
    expect(names(rows.slice(0, 1), "2027-01-08T00:00")).toEqual({ next: null, month: [], isThisMonth: false });
    expect(names([], "2027-01-08T00:00").month).toEqual([]);
  });

  it("住所が未登録・地図の範囲外の会場には位置を付けない", () => {
    const s = getSchedule(
      [row("a", "2027-01-07T10:00", { map_lng: null, map_lat: null }), row("b", "2027-01-08T10:00", { map_lng: 139.7, map_lat: 35.66 })],
      at("2027-01-01T00:00")
    );
    expect(s.month.map((e) => e.at)).toEqual([null, null]);
  });
});

describe("isOnMap", () => {
  it("福岡市中心部だけを範囲内とする", () => {
    expect(isOnMap(130.354507, 33.582413)).toBe(true);
    expect(isOnMap(130.4208, 33.5897)).toBe(false);
  });
});

describe("表示の形", () => {
  it("日本語と英語の日付・時刻", () => {
    expect(formatEventDay("2027-01-07", "ja")).toEqual({ month: "1月", day: "1.7", weekday: "木曜日", full: "1月7日(木)" });
    expect(formatEventDay("2027-01-07", "en")).toEqual({ month: "January", day: "Jan 7", weekday: "Thursday", full: "Thu, Jan 7" });
    const event = getSchedule([row("a", "2027-01-07T09:05")], at("2027-01-01T00:00")).month[0];
    expect(formatEventTime(event, "ja")).toBe("9:05〜11:05");
    expect(formatEventTime(event, "en")).toBe("9:05–11:05");
  });
});
