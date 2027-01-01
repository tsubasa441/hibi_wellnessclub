"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { pickText, type Lang } from "@/lib/lang";
import type { MapTheme } from "@/lib/mapTheme";
import { getRouteStep } from "@/lib/mapRoute";
import { formatEventDay, formatEventTime, getDayOfMonth, type SiteEvent } from "@/lib/siteEvents";
import FukuokaMap from "./FukuokaMap";
import MonthRoute from "./MonthRoute";

const LAST_DAY = 31;

type Props = { events: SiteEvent[]; isThisMonth: boolean; theme: MapTheme; lang: Lang };

export default function MonthLine({ events, isThisMonth, theme, lang }: Props) {
  const t = pickText(lang);
  const section = useRef<HTMLElement>(null);
  const position = useRef(0);
  const [day, setDay] = useState(1);
  const [current, setCurrent] = useState(-1);
  const [mapFailed, setMapFailed] = useState(false);
  const handleMapError = useCallback(() => setMapFailed(true), []);

  const days = events.map((e) => getDayOfMonth(e.date));
  const dayKey = days.join(",");
  const useMap = !mapFailed && events.some((e) => e.at);

  useEffect(() => {
    const stops = dayKey.split(",").map(Number);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function update() {
      if (!section.current) return;
      if (still) {
        setDay(LAST_DAY);
        return;
      }
      const scrollable = section.current.offsetHeight - window.innerHeight;
      const step = getRouteStep(-section.current.getBoundingClientRect().top / scrollable, stops.length);
      position.current = step.position;
      setCurrent(step.current);
      // 線で表すときの日付。会場の間の割合を、日付の間隔に置き換える
      const i = Math.floor(step.position);
      const from = i ? stops[Math.min(i, stops.length) - 1] : 1;
      setDay(from + ((stops[i] ?? from) - from) * (step.position - i));
    }

    const frame = requestAnimationFrame(update);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [dayKey]);

  const labels = events.map((e) => formatEventDay(e.date, lang));
  const { month } = labels[0];
  const event = events[current];

  return (
    <section ref={section} className={`month ${theme}`} aria-label={t(`${month}の開催予定`, `Schedule for ${month}`)}>
      <div className="stage">
        {useMap ? (
          <FukuokaMap
            venues={events.map((e) => e.at)}
            labels={labels.map((l) => l.day)}
            theme={theme}
            position={position}
            onError={handleMapError}
          />
        ) : (
          <MonthRoute days={days} labels={labels.map((l, i) => t(l.day, String(days[i])))} day={day} />
        )}
        <div className="info">
          {event ? (
            <>
              <div className="day">{labels[current].day}</div>
              <h3>{event.name}</h3>
              <p>
                {labels[current].weekday}
                {t("　", " ")}
                {formatEventTime(event, lang)}
                <br />
                {event.place}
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
                    {isThisMonth ? "今月" : month}も福岡の街を舞台に、
                    <br />
                    たくさん体を動かしていきます。
                  </>,
                  `${isThisMonth ? "This month" : `In ${month}`} too, the city of Fukuoka is our stage, and we will be moving a lot.`
                )}
              </p>
            </>
          )}
        </div>
        {useMap && (
          <p className="credit">
            {t("地図：", "Map: ")}
            <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
              © OpenStreetMap contributors
            </a>
            {t("、国土数値情報（国土交通省）を加工", ", National Land Numerical Information (MLIT), modified")}
          </p>
        )}
      </div>
    </section>
  );
}
