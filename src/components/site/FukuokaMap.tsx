"use client";

import { useEffect, useRef, type RefObject } from "react";
import type { MapTheme } from "@/lib/mapTheme";
import type { CityMap, LngLat, MapData } from "./cityMap";

type Props = {
  venues: (LngLat | null)[];
  labels: string[];
  theme: MapTheme;
  position: RefObject<number>;
  onError: () => void;
};

// 立体地図。画面に近づいてから、3D の部品と地図データを読み込む
export default function FukuokaMap({ venues, labels, theme, position, onError }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const labelNodes = useRef<(HTMLSpanElement | null)[]>([]);
  const venueKey = JSON.stringify(venues);

  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    let map: CityMap | null = null;
    let loading = false;
    let closed = false;
    let visible = false;

    async function load() {
      loading = true;
      try {
        const [{ createCityMap }, data] = await Promise.all([
          import("./cityMap"),
          fetch("/map/fukuoka.json").then((r) => {
            if (!r.ok) throw new Error("map data");
            return r.json() as Promise<MapData>;
          }),
        ]);
        if (closed || !node) return;
        map = createCityMap({
          canvas: node,
          labels: labelNodes.current,
          venues: JSON.parse(venueKey) as (LngLat | null)[],
          data,
          theme,
          still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          getPosition: () => position.current ?? 0,
        });
        node.classList.add("ready");
        if (visible) map.start();
      } catch {
        if (!closed) onError();
      }
    }

    const loader = new IntersectionObserver(([entry]) => entry.isIntersecting && !loading && load(), { rootMargin: "150% 0px" });
    const player = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) map?.start();
      else map?.stop();
    });
    const sizer = new ResizeObserver(() => map?.resize());
    loader.observe(node);
    player.observe(node);
    sizer.observe(node);
    return () => {
      closed = true;
      loader.disconnect();
      player.disconnect();
      sizer.disconnect();
      map?.dispose();
    };
  }, [venueKey, theme, position, onError]);

  return (
    <div className="map" aria-hidden="true">
      {/* 会場や配色が変わると描画先ごと作り直す（一度閉じた描画先は使い回せない） */}
      <canvas key={`${theme}${venueKey}`} ref={canvas} />
      {labels.map((label, i) => (
        <span
          key={i}
          ref={(el) => {
            labelNodes.current[i] = el;
          }}
        >
          {label}
        </span>
      ))}
    </div>
  );
}
