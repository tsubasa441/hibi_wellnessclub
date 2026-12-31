// トップページの立体地図（FukuokaMap）用のデータ public/map/fukuoka.json を作る。
// 使い方: node scripts/build-map-data.mjs <元データのフォルダ>
//   pref.json  … https://github.com/smartnews-smri/japan-topography の市区町村 s0010（国土数値情報 行政区域を加工）
//   roads.json … OpenStreetMap（Overpass API）の highway=trunk/primary/secondary/tertiary。範囲 33.570,130.345,33.602,130.415
//   water.json … 同 natural=water・leisure=park（同じ範囲）と natural=coastline（33.55,130.30,33.63,130.45）
//   bld.json   … 同 building。範囲 33.574,130.349,33.597,130.411。いずれも out geom
// 座標は原点（ORIGIN）からの東・北のメートル。県の形だけ 10m 単位
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2];
const read = (name) => JSON.parse(readFileSync(join(dir, name), "utf8"));
const ORIGIN = { lng: 130.383, lat: 33.585 };
const M_LAT = 110940;
const M_LNG = 111320 * Math.cos((ORIGIN.lat * Math.PI) / 180);
const xy = (lng, lat) => [(lng - ORIGIN.lng) * M_LNG, (lat - ORIGIN.lat) * M_LAT];
const line = (geometry) => geometry.map((p) => xy(p.lon, p.lat));

const VENUES = [
  [130.37999, 33.590237], [130.39801, 33.580143], [130.398438, 33.579437], [130.406815, 33.578613],
  [130.391983, 33.585304], [130.354507, 33.582413], [130.395737, 33.585732],
].map((v) => xy(...v));
const venueDistance = ([x, y]) => Math.min(...VENUES.map(([a, b]) => Math.hypot(a - x, b - y)));

function simplify(points, tolerance) {
  if (points.length < 3) return points;
  const [a, b] = [points[0], points.at(-1)];
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let index = 0;
  let max = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i];
    const d = length
      ? Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / length
      : Math.hypot(p[0] - a[0], p[1] - a[1]);
    if (d > max) [max, index] = [d, i];
  }
  if (max <= tolerance) return [a, b];
  return [...simplify(points.slice(0, index + 1), tolerance).slice(0, -1), ...simplify(points.slice(index), tolerance)];
}

const area = (r) => Math.abs(r.reduce((s, p, i) => {
  const q = r[(i + 1) % r.length];
  return s + p[0] * q[1] - q[0] * p[1];
}, 0)) / 2;
const flat = (points, unit = 1) => points.flatMap(([x, y]) => [Math.round(x / unit), Math.round(y / unit)]);
const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.5;

// 端がつながる線どうしを1本にまとめる
function join_(lines) {
  const rest = lines.map((l) => [...l]);
  const out = [];
  while (rest.length) {
    let current = rest.shift();
    for (let found = true; found; ) {
      found = false;
      for (let i = 0; i < rest.length; i++) {
        const l = rest[i];
        if (near(current.at(-1), l[0])) current = [...current, ...l.slice(1)];
        else if (near(current.at(-1), l.at(-1))) current = [...current, ...l.reverse().slice(1)];
        else if (near(current[0], l.at(-1))) current = [...l, ...current.slice(1)];
        else if (near(current[0], l[0])) current = [...l.reverse(), ...current.slice(1)];
        else continue;
        rest.splice(i, 1);
        found = true;
        break;
      }
    }
    out.push(current);
  }
  return out;
}

const openRing = (r) => (near(r[0], r.at(-1)) ? r.slice(0, -1) : r);
function polygons(elements, minArea, tolerance) {
  const rings = elements.flatMap((e) =>
    e.type === "way"
      ? [line(e.geometry)]
      : join_(e.members.filter((m) => m.type === "way" && m.role === "outer" && m.geometry).map((m) => line(m.geometry)))
  );
  return rings
    .filter((r) => r.length > 3 && near(r[0], r.at(-1)) && area(r) > minArea)
    .map((r) => flat(openRing(simplify(r, tolerance))))
    .filter((r) => r.length >= 6);
}

// 建物は、向きを合わせた1つの箱にする（面積は元の建物に合わせる）
function box(ring) {
  let best = null;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const t = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const [c, s] = [Math.cos(t), Math.sin(t)];
    const u = ring.map((p) => p[0] * c + p[1] * s);
    const v = ring.map((p) => -p[0] * s + p[1] * c);
    const [u0, u1, v0, v1] = [Math.min(...u), Math.max(...u), Math.min(...v), Math.max(...v)];
    const size = (u1 - u0) * (v1 - v0);
    if (!best || size < best.size) {
      const [mu, mv] = [(u0 + u1) / 2, (v0 + v1) / 2];
      best = { size, w: u1 - u0, d: v1 - v0, t, x: mu * c - mv * s, y: mu * s + mv * c };
    }
  }
  return best;
}

const buildings = [];
for (const e of read("bld.json").elements) {
  if (["roof", "carport", "shed", "construction"].includes(e.tags.building)) continue;
  const ring = openRing(line(e.geometry));
  if (ring.length < 3) continue;
  const size = area(ring);
  const b = box(ring);
  const distance = venueDistance([b.x, b.y]);
  if (size < (distance < 380 ? 90 : distance < 800 ? 260 : 600)) continue;
  const levels = parseFloat(e.tags["building:levels"]);
  const height = parseFloat(e.tags.height) || levels * 3.4 || 7 + (e.id % 7) + Math.min(14, size / 120);
  const k = Math.sqrt(Math.min(1, size / b.size));
  buildings.push([b.x, b.y, b.w * k, b.d * k, (((b.t * 180) / Math.PI) % 180 + 180) % 180, Math.min(160, height)].map(Math.round));
}

const roads = read("roads.json").elements.map((e) => [
  e.tags.highway === "tertiary" ? 0 : e.tags.highway === "secondary" ? 1 : 2,
  ...flat(simplify(line(e.geometry), 3)),
]);

const water = read("water.json").elements;
const coast = join_(water.filter((e) => e.tags.natural === "coastline").map((e) => line(e.geometry)));
const shore = simplify(coast.filter((l) => !near(l[0], l.at(-1))).sort((a, b) => b.length - a.length)[0], 6);
if (shore[0][0] < shore.at(-1)[0]) shore.reverse();
const [east, west] = [shore[0], shore.at(-1)];

const ring = (r) => openRing(simplify(r.map((p) => xy(...p)), 60));
const prefecture = read("pref.json").features.flatMap((f) =>
  (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates)
    .map((p) => ring(p[0]))
    .filter((r) => r.length > 2 && area(r) > 400000)
    .map((r) => flat(r, 10))
);

const data = {
  origin: ORIGIN,
  buildings: buildings.flat(),
  roads,
  water: polygons(water.filter((e) => e.tags.natural === "water"), 1500, 4),
  parks: polygons(water.filter((e) => e.tags.leisure === "park"), 4000, 5),
  land: flat([...shore, [west[0], -4200], [east[0], -4200]]),
  sea: flat([...shore, [west[0], 9500], [east[0], 9500]]),
  islands: coast.filter((l) => near(l[0], l.at(-1)) && area(l) > 5000).map((l) => flat(openRing(simplify(l, 8)))),
  prefecture,
};
mkdirSync("public/map", { recursive: true });
writeFileSync("public/map/fukuoka.json", JSON.stringify(data));
console.log({
  buildings: buildings.length, roads: roads.length, water: data.water.length, parks: data.parks.length,
  shore: shore.length, east, west, islands: data.islands.length, prefecture: prefecture.length,
});
