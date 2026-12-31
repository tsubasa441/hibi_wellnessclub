"use client";

import { useEffect, useRef, useState } from "react";
import { pickText, type Lang } from "@/lib/lang";
import { formatEventDay, getEventText, getMonthDay, type SiteEvent } from "@/lib/siteEvents";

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

export default function MonthLine({ events, lang }: { events: (SiteEvent & { date: string })[]; lang: Lang }) {
  const t = pickText(lang);
  const section = useRef<HTMLElement>(null);
  const path = useRef<SVGPathElement>(null);
  const [shape, setShape] = useState(WIDE);
  const [line, setLine] = useState<Line | null>(null);
  const [day, setDay] = useState(1);
  const [current, setCurrent] = useState(-1);

  const dates = events.map((e) => getMonthDay(e.date));
  const dayKey = dates.map((d) => d.day).join(",");

  useEffect(() => {
    const days = dayKey.split(",").map(Number);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function measure() {
      const next = window.innerWidth <= 820 ? NARROW : WIDE;
      setShape(next);
      if (!path.current) return;
      path.current.setAttribute("d", next.d);
      const length = path.current.getTotalLength();
      const points = days.map((d) => {
        const p = path.current!.getPointAtLength(((d - 1) / (DAYS - 1)) * length);
        return { x: p.x, y: p.y };
      });
      setLine({ shape: next, length, points });
    }

    function update() {
      if (!section.current) return;
      if (still) {
        setDay(DAYS);
        return;
      }
      const scrollable = section.current.offsetHeight - window.innerHeight;
      const progress = Math.min(1, Math.max(0, -section.current.getBoundingClientRect().top / scrollable));
      // 各イベントに同じ長さのスクロールを割り当て、日付の間隔は線の上だけで表す
      const t = progress * (days.length + 0.6);
      const i = Math.min(days.length, Math.floor(t));
      const from = i ? days[i - 1] : 1;
      const to = i < days.length ? days[i] : DAYS;
      setDay(from + (to - from) * Math.min(1, Math.max(0, (t - i - 0.45) / 0.55)));
      setCurrent(i - 1);
    }

    function refresh() {
      measure();
      update();
    }

    const frame = requestAnimationFrame(refresh);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", refresh);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", refresh);
    };
  }, [dayKey]);

  const labels = events.map((e) => formatEventDay(e.date, lang));
  const { month } = labels[0];
  const event = events[current];
  const text = event && getEventText(event, lang);
  const days = dates.map((d) => d.day);

  return (
    <section ref={section} className="month" aria-label={t(`${month}の開催予定`, `Schedule for ${month}`)}>
      <div className="stage">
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
                  <g key={events[i].id}>
                    <circle className={`dot ${on}`} cx={p.x} cy={p.y} r="7" />
                    <text className={`lbl ${on}`} x={p.x + 16} y={p.y + (isLabelAbove(days, i) ? -12 : 24)}>
                      {t(labels[i].day, String(days[i]))}
                    </text>
                  </g>
                );
              })}
            </>
          )}
        </svg>
        <div className="info">
          {event ? (
            <>
              <div className="day">
                {labels[current].day}
              </div>
              <h3>{event.name}</h3>
              <p>
                {labels[current].weekday}{text.time && `${t("　", " ")}${text.time}`}
                {text.place && (
                  <>
                    <br />
                    {text.place}
                  </>
                )}
              </p>
            </>
          ) : (
            <>
              <h2 className="intro">
                {t(`${month}の`, month)}
                <br />
                {t("スケジュール", "schedule")}
              </h2>
              <p>
                {t(
                  <>
                    今月も福岡の街を舞台に、
                    <br />
                    たくさん体を動かしていきます。
                  </>,
                  "This month too, the city of Fukuoka is our stage, and we will be moving a lot."
                )}
              </p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
