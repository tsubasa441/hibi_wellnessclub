import { getJstParts, getTodayJst } from "@/lib/date";
import type { Lang } from "@/lib/lang";

// 管理画面のイベント（events）のうち、トップページで使う列
export type EventRow = {
  id: string;
  title: string;
  start_at: string;
  end_at: string | null;
  location: string;
  map_lng: number | null;
  map_lat: number | null;
};

export type SiteEvent = {
  id: string;
  name: string;
  date: string;
  startTime: string;
  time: string;
  place: string;
  // 会場の [経度, 緯度]。住所が未登録・地図の範囲外なら null
  at: [number, number] | null;
};

export type Schedule = {
  next: SiteEvent | null;
  month: SiteEvent[];
  isThisMonth: boolean;
};

const pad = (n: number) => String(n).padStart(2, "0");

// 立体地図（public/map/fukuoka.json）に道路と建物がある範囲
export function isOnMap(lng: number, lat: number): boolean {
  return lng >= 130.345 && lng <= 130.415 && lat >= 33.57 && lat <= 33.602;
}

function formatTime(iso: string): string {
  const { hours, minutes } = getJstParts(new Date(iso));
  return `${hours}:${pad(minutes)}`;
}

function toSiteEvent(row: EventRow): SiteEvent {
  const startTime = formatTime(row.start_at);
  return {
    id: row.id,
    name: row.title,
    date: getTodayJst(new Date(row.start_at)),
    startTime,
    time: row.end_at ? `${startTime}〜${formatTime(row.end_at)}` : startTime,
    place: row.location,
    at: row.map_lng !== null && row.map_lat !== null && isOnMap(row.map_lng, row.map_lat) ? [row.map_lng, row.map_lat] : null,
  };
}

// rows は公開中のイベント（今月の1日以降・開始の早い順）。
// 次の開催＝まだ始まっていない最初の回。月の日程＝今日以降で最初に開催がある月の全日程（終わった回も含む）
export function getSchedule(rows: EventRow[], now: Date): Schedule {
  const today = getTodayJst(now);
  const events = rows.map(toSiteEvent);
  const next = events[rows.findIndex((r) => new Date(r.start_at) > now)] ?? null;
  const month = events.find((e) => e.date >= today)?.date.slice(0, 7);
  return {
    next,
    month: month ? events.filter((e) => e.date.startsWith(month)) : [],
    isThisMonth: month === today.slice(0, 7),
  };
}

const WEEKDAYS_JA = ["日", "月", "火", "水", "木", "金", "土"];
const WEEKDAYS_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function getDayOfMonth(date: string): number {
  return Number(date.slice(8, 10));
}

export type EventDay = {
  month: string; // 1月 / January
  day: string; // 1.7 / Jan 7
  weekday: string; // 木曜日 / Thursday
  full: string; // 1月7日(木) / Thu, Jan 7
};

export function formatEventDay(date: string, lang: Lang): EventDay {
  const month = Number(date.slice(5, 7));
  const day = getDayOfMonth(date);
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  if (lang === "ja") {
    const w = WEEKDAYS_JA[weekday];
    return { month: `${month}月`, day: `${month}.${day}`, weekday: `${w}曜日`, full: `${month}月${day}日(${w})` };
  }
  const monthEn = MONTHS_EN[month - 1];
  const dayEn = `${monthEn.slice(0, 3)} ${day}`;
  return { month: monthEn, day: dayEn, weekday: WEEKDAYS_EN[weekday], full: `${WEEKDAYS_EN[weekday].slice(0, 3)}, ${dayEn}` };
}

export function formatEventTime(event: SiteEvent, lang: Lang): string {
  return lang === "ja" ? event.time : event.time.replace("〜", "–");
}
