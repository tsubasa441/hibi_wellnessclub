import type { MapTheme } from "@/lib/mapTheme";

type Palette = {
  background: number;
  // 福岡県の地図
  top: number;
  side: number;
  border: number;
  // 市内の地図
  land: number;
  sea: number;
  park: number;
  water: number;
  // 細い道・中くらいの道・太い道
  roads: [number, number, number];
  lowBuilding: number;
  highBuilding: number;
  groundLight: number;
  // 会場と道のり
  accent: number;
  waiting: number;
  visited: number;
  runner: number;
};

// 文字の側の色は site.css の .month と .month.day で決める。背景色は両方でそろえる
export const MAP_PALETTES: Record<MapTheme, Palette> = {
  night: {
    background: 0x0a0a0a,
    top: 0x2b2b2b,
    side: 0x5a3322,
    border: 0x6a6a6a,
    land: 0x171717,
    sea: 0x10222c,
    park: 0x1c2a20,
    water: 0x14303d,
    roads: [0x4d4d4d, 0x616161, 0x737373],
    lowBuilding: 0x555555,
    highBuilding: 0x898989,
    groundLight: 0x222222,
    accent: 0xff7a3d,
    waiting: 0x9a9a9a,
    visited: 0xffffff,
    runner: 0xffffff,
  },
  day: {
    background: 0xfafaec,
    top: 0xc3d0c5,
    side: 0x9db3a3,
    border: 0xfafaec,
    land: 0xe9ebdc,
    sea: 0xbcd3d6,
    park: 0xb4c8ac,
    water: 0xa9c7cc,
    roads: [0xfafaf2, 0xffffff, 0xffffff],
    lowBuilding: 0xd3d5c6,
    highBuilding: 0x9fb3a4,
    groundLight: 0xb9bfae,
    accent: 0xc8613a,
    waiting: 0x6a7e70,
    visited: 0x2f6a51,
    runner: 0xc8613a,
  },
};
