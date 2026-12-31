import { describe, expect, it } from "vitest";
import { formatEventDay, getEventText, getMonthDay, getMonthEvents, mergeEvents, type SiteLink } from "./siteEvents";

const details = [
  { formId: "AAA", date: "2027-01-07", type: "running" as const, name: "CITY RUN", time: "19:00〜21:00", place: "A", price: "1,000円", capacity: 10 },
  { formId: "BBB", date: "2027-01-10", type: "yoga" as const, name: "Morning", time: "9:00〜10:00", place: "B", price: "2,000円", capacity: 5 },
];
const link = (over: Partial<SiteLink>): SiteLink => ({
  id: "1",
  title: "CITY RUN",
  url: "https://docs.google.com/forms/d/e/AAA/viewform",
  event_date: "2027-01-07",
  ...over,
});

describe("mergeEvents", () => {
  it("フォームの ID が同じなら時刻や会場を補い、リンクの URL を使う", () => {
    const [e] = mergeEvents([link({ title: "別の名前", url: "https://docs.google.com/forms/d/e/AAA/viewform?x=1" })], details);
    expect(e).toMatchObject({ id: "1", name: "CITY RUN", time: "19:00〜21:00", url: "https://docs.google.com/forms/d/e/AAA/viewform?x=1" });
  });

  it("短縮 URL でも、開催日とタイトルが同じなら補う", () => {
    expect(mergeEvents([link({ title: "City Run", url: "https://forms.gle/x" })], details)[0].place).toBe("A");
  });

  it("開催日が変わったリンクには、古い時刻や会場を出さない", () => {
    const [e] = mergeEvents([link({ event_date: "2027-01-08" })], details);
    expect(e).toMatchObject({ name: "CITY RUN", date: "2027-01-08", type: "running" });
    expect(e.time).toBeUndefined();
  });

  it("新しく登録されたリンクも、タイトルと日付だけで載せる", () => {
    const [e] = mergeEvents([link({ title: "夜ヨガ", url: "https://forms.gle/y", event_date: null })], details);
    expect(e).toEqual({ id: "1", name: "夜ヨガ", url: "https://forms.gle/y", date: null, type: "yoga" });
  });
});

describe("getMonthEvents", () => {
  it("終わった回を補い、中止などでリンクから消えたこれからの回は出さない", () => {
    const upcoming = mergeEvents([link({ id: "9", title: "Boxing", url: "https://forms.gle/z", event_date: "2027-01-17" })], details);
    expect(getMonthEvents(upcoming, "2027-01-09", details).map((e) => e.name)).toEqual(["CITY RUN", "Boxing"]);
  });

  it("日付のあるイベントが無ければ空にする", () => {
    expect(getMonthEvents(mergeEvents([link({ event_date: null })], details), "2027-01-01", details)).toEqual([]);
  });
});

describe("getMonthDay", () => {
  it("月・日・曜日を返す", () => {
    expect(getMonthDay("2027-01-07")).toEqual({ month: 1, day: 7, weekday: "木" });
  });
});

describe("formatEventDay", () => {
  it("日本語の日付", () => {
    expect(formatEventDay("2027-01-07", "ja")).toEqual({ month: "1月", day: "1.7", weekday: "木曜日", full: "1月7日(木)" });
  });

  it("英語の日付", () => {
    expect(formatEventDay("2027-01-07", "en")).toEqual({ month: "January", day: "Jan 7", weekday: "Thursday", full: "Thu, Jan 7" });
    expect(formatEventDay("2027-12-31", "en").full).toBe("Fri, Dec 31");
  });
});

describe("getEventText", () => {
  const event = { id: "1", name: "RUN", url: "https://forms.gle/a", date: "2027-01-07", type: null, time: "19:15〜21:20", place: "SUGARY 今泉店", placeEn: "SUGARY Imaizumi" };

  it("日本語はそのまま、英語は英語の会場名と時刻の区切りにする", () => {
    expect(getEventText(event, "ja")).toEqual({ time: "19:15〜21:20", place: "SUGARY 今泉店" });
    expect(getEventText(event, "en")).toEqual({ time: "19:15–21:20", place: "SUGARY Imaizumi" });
  });

  it("英語の会場名が無ければ元の会場名を使う", () => {
    expect(getEventText({ ...event, time: undefined, placeEn: undefined }, "en")).toEqual({ time: undefined, place: "SUGARY 今泉店" });
  });
});
