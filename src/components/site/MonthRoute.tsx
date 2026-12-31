"use client";

import { useEffect, useRef, useState } from "react";

const DAYS = 31;
const WIDE = {
  viewBox: "0 0 1000 780",
  d: "M50 720C190 690 130 520 290 500S480 660 620 590S640 400 480 350S330 150 510 120S760 260 930 70",
};
const NARROW = {
  viewBox: "0 0 640 720",
  d: "M60 680C180 560 40 470 190 430S470 520 520 400S250 330 190 230S420 60 590 50",
};

type Line = { shape: typeof WIDE; length: number; points: { x: number; y: number }[] };

// 近い日付どうしの文字が重ならないよう、翌日にも開催がある日と、間があく日の文字を線の上側に置く
function isLabelAbove(days: number[], i: number): boolean {
  const next = (days[i + 1] ?? Infinity) - days[i];
  const previous = days[i] - (days[i - 1] ?? -Infinity);
  return next <= 1 || (previous <= 2 && next > 2);
}

// 立体地図を出せないとき（3D に対応していない端末・会場の場所が分からない月）に使う、1か月の線
export default function MonthRoute({ days, labels, day }: { days: number[]; labels: string[]; day: number }) {
  const path = useRef<SVGPathElement>(null);
  const [shape, setShape] = useState(WIDE);
  const [line, setLine] = useState<Line | null>(null);
  const dayKey = days.join(",");

  useEffect(() => {
    function measure() {
      const next = window.innerWidth <= 820 ? NARROW : WIDE;
      setShape(next);
      if (!path.current) return;
      path.current.setAttribute("d", next.d);
      const length = path.current.getTotalLength();
      const points = dayKey.split(",").map((d) => {
        const p = path.current!.getPointAtLength(((Number(d) - 1) / (DAYS - 1)) * length);
        return { x: p.x, y: p.y };
      });
      setLine({ shape: next, length, points });
    }
    const frame = requestAnimationFrame(measure);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", measure);
    };
  }, [dayKey]);

  return (
    <svg viewBox={shape.viewBox} aria-hidden="true">
      <path ref={path} className="base" d={shape.d} />
      {line && (
        <>
          <path
            className="go"
            d={line.shape.d}
            strokeDasharray={line.length}
            strokeDashoffset={line.length * (1 - (day - 1) / (DAYS - 1))}
          />
          {line.points.map((p, i) => {
            const on = days[i] <= day + 0.01 ? "on" : "";
            return (
              <g key={i}>
                <circle className={`dot ${on}`} cx={p.x} cy={p.y} r="7" />
                <text className={`lbl ${on}`} x={p.x + 16} y={p.y + (isLabelAbove(days, i) ? -12 : 24)}>
                  {labels[i]}
                </text>
              </g>
            );
          })}
        </>
      )}
    </svg>
  );
}
