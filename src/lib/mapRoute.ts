export type RouteStep = {
  // 0 = 福岡県の全体、1 = 1件目の会場、n = n件目の会場。間の値は移動中
  position: number;
  // 情報を出すイベントの番号。-1 は冒頭の見出し
  current: number;
};

// 県全体から1件目の会場へ降りるまでと、最後の会場で止まる長さ（1 = イベント1件分のスクロール）
const INTRO = 1.8;
const OUTRO = 0.6;
// 会場に着いてから次へ動き出すまでの割合
const STAY = 0.45;

function ease(x: number): number {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}

export function getRouteStep(progress: number, count: number): RouteStep {
  if (count < 1) return { position: 0, current: -1 };
  const scrolled = Math.min(1, Math.max(0, progress)) * (INTRO + count - 1 + OUTRO);
  if (scrolled < INTRO) {
    return { position: ease((scrolled - 0.25) / (INTRO - 0.25)), current: scrolled > INTRO - 0.2 ? 0 : -1 };
  }
  const index = Math.min(count - 1, Math.floor(scrolled - INTRO));
  if (index === count - 1) return { position: count, current: index };
  const moved = (scrolled - INTRO - index - STAY) / (1 - STAY);
  return { position: index + 1 + ease(moved), current: moved > 0.75 ? index + 1 : index };
}
