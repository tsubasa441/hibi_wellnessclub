"use client";

import { useEffect, useRef } from "react";

export default function CityFilm() {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // 端末の省電力設定などで自動再生が止められたときは、静止画のまま表示する
    video.current?.play().catch(() => {});
  }, []);

  return (
    <video
      ref={video}
      src="/videos/hibi-hero.mp4"
      poster="/images/hibi-hero-poster.jpg"
      muted
      loop
      playsInline
      preload="metadata"
      aria-hidden="true"
    />
  );
}
