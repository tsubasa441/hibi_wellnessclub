import { getJstParts } from "@/lib/date";
import type { Lang } from "@/lib/lang";

const TYPE_LABELS: Record<string, { ja: string; en: string }> = {
  yoga: { ja: "ヨガ", en: "Yoga" },
  training: { ja: "トレーニング", en: "Training" },
  running: { ja: "ランニング", en: "Running" },
  boxing: { ja: "ボクシング", en: "Boxing" },
  pilates: { ja: "ピラティス", en: "Pilates" },
  agriculture: { ja: "農業体験", en: "Agriculture" },
};

const DAYS_JA = ["日", "月", "火", "水", "木", "金", "土"];
const DAYS_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_EN_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const pad = (n: number) => String(n).padStart(2, "0");

export function eventTypeLabel(lang: Lang, type: string): string {
  return TYPE_LABELS[type]?.[lang] ?? type;
}

export function monthName(month: number): string {
  return MONTHS_EN_LONG[month - 1];
}

// 日本語 2027/01/07（木）、英語 Thu, Jan 7, 2027（いずれも日本時間）。bracket は曜日の括弧
export function formatEventDate(lang: Lang, iso: string, bracket: "full" | "half" = "full"): string {
  const { year, month, day, dayOfWeek } = getJstParts(new Date(iso));
  if (lang === "en") return `${DAYS_EN[dayOfWeek]}, ${MONTHS_EN[month - 1]} ${day}, ${year}`;
  const weekday = DAYS_JA[dayOfWeek];
  return `${year}/${pad(month)}/${pad(day)}${bracket === "half" ? `(${weekday})` : `（${weekday}）`}`;
}

// 年を省いた短い日付。日本語 1月7日（木）、英語 Thu, Jan 7
export function formatEventDateShort(lang: Lang, iso: string): string {
  const { month, day, dayOfWeek } = getJstParts(new Date(iso));
  if (lang === "en") return `${DAYS_EN[dayOfWeek]}, ${MONTHS_EN[month - 1]} ${day}`;
  return `${month}月${day}日（${DAYS_JA[dayOfWeek]}）`;
}
