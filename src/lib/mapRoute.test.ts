import { describe, expect, it } from "vitest";
import { getRouteStep } from "./mapRoute";

describe("getRouteStep", () => {
  it("最初は県全体と見出し、最後はすべての会場の全体像と見出しで止まる", () => {
    expect(getRouteStep(0, 8)).toEqual({ position: 0, current: -1 });
    expect(getRouteStep(1, 8)).toEqual({ position: 9, current: -1 });
    expect(getRouteStep(1, 1)).toEqual({ position: 2, current: -1 });
  });

  it("すべての会場を日付順にたどり、戻らない", () => {
    const steps = Array.from({ length: 2001 }, (_, i) => getRouteStep(i / 2000, 8));
    expect([...new Set(steps.map((s) => s.current))]).toEqual([-1, 0, 1, 2, 3, 4, 5, 6, 7]);
    expect(steps.findLastIndex((s) => s.current === 7)).toBeLessThan(steps.findIndex((s) => s.position === 9));
    expect(steps.filter((s) => s.position === 9).length).toBeGreaterThan(100);
    for (let i = 1; i < steps.length; i++) {
      expect(steps[i].position).toBeGreaterThanOrEqual(steps[i - 1].position);
      expect(steps[i].position - steps[i - 1].position).toBeLessThan(0.05);
    }
  });

  it("イベントが無い・範囲外の値でも壊れない", () => {
    expect(getRouteStep(0.5, 0)).toEqual({ position: 0, current: -1 });
    expect(getRouteStep(-1, 3)).toEqual({ position: 0, current: -1 });
    expect(getRouteStep(2, 3)).toEqual({ position: 4, current: -1 });
  });
});
