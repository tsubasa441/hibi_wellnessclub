import { getTodayJst } from "@/lib/date";

// トップの立体地図の配色。night＝黒い背景、day＝クリーム色の背景
export type MapTheme = "night" | "day";

const DAY_MS = 24 * 60 * 60 * 1000;

// 日本時間の月曜 0:00 に、1週間ごとに入れ替える（2026-12-28 の週が night、2027-01-04 の週が day）
export function getMapTheme(now: Date): MapTheme {
  const days = Date.parse(getTodayJst(now)) / DAY_MS;
  // 1970-01-01 は木曜日。3日足すと、月曜日が週の始まりになる
  return Math.floor((days + 3) / 7) % 2 ? "day" : "night";
}
