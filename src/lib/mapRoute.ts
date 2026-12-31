export type RouteStep = {
  // 0 = 福岡県の全体、1 = 1件目の会場、n = n件目の会場、件数+1 = たどった会場すべての全体像。間の値は移動中
  position: number;
  // 情報を出すイベントの番号。-1 は見出し（冒頭と、最後の全体像）
  current: number;
};

// 県全体から1件目の会場へ降りる・最後の会場から全体像へ引く・全体像で止まる長さ（1 = イベント1件分のスクロール）
const INTRO = 1.8;
const PULL_BACK = 1;
const OVERVIEW = 0.8;
// 会場に着いてから次へ動き出すまでの割合
const STAY = 0.45;

function ease(x: number): number {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}

export function getRouteStep(progress: number, count: number): RouteStep {
  if (count < 1) return { position: 0, current: -1 };
  const scrolled = Math.min(1, Math.max(0, progress)) * (INTRO + count - 1 + STAY + PULL_BACK + OVERVIEW);
  if (scrolled < INTRO) {
    return { position: ease((scrolled - 0.25) / (INTRO - 0.25)), current: scrolled > INTRO - 0.2 ? 0 : -1 };
  }
  const index = Math.min(count - 1, Math.floor(scrolled - INTRO));
  if (index === count - 1) {
    const pulled = (scrolled - INTRO - index - STAY) / PULL_BACK;
    return { position: count + ease(pulled), current: pulled > 0.5 ? -1 : index };
  }
  const moved = (scrolled - INTRO - index - STAY) / (1 - STAY);
  return { position: index + 1 + ease(moved), current: moved > 0.75 ? index + 1 : index };
}
