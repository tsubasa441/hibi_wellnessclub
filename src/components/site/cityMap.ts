import {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Float32BufferAttribute, Fog,
  Group, HemisphereLight, InstancedMesh, LineBasicMaterial, LineSegments, Material, MathUtils, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, Object3D, PerspectiveCamera, PointLight, QuadraticBezierCurve3, RingGeometry, Scene, Shape,
  ShapeGeometry, SphereGeometry, TubeGeometry, Vector3, WebGLRenderer,
} from "three";
import type { MapTheme } from "@/lib/mapTheme";
import { MAP_PALETTES } from "./mapPalettes";

// 長さの単位は 100m。x = 東、z = 南、y = 上
export type LngLat = [number, number];

export type MapData = {
  origin: { lng: number; lat: number };
  buildings: number[];
  roads: number[][];
  water: number[][];
  parks: number[][];
  land: number[];
  sea: number[];
  islands: number[][];
  prefecture: number[][];
};

type Options = {
  canvas: HTMLCanvasElement;
  labels: (HTMLElement | null)[];
  venues: (LngLat | null)[];
  data: MapData;
  theme: MapTheme;
  // 動きを減らす設定のとき。最初から全会場の全体像で止める
  still: boolean;
  getPosition: () => number;
};

export type CityMap = { start: () => void; stop: () => void; resize: () => void; dispose: () => void };

const VENUE_DISTANCE = 8.5;
const OVERVIEW_DISTANCE = 2300;
const PIN_HEIGHT = 1.7;
// 低い建物が多く平らに見えるため、高さを強調する
const HEIGHT_SCALE = 1.7;
const PHONE_WIDTH = 820;
const ROAD_WIDTH = [0.07, 0.11, 0.18];

type View = { target: Vector3; distance: number; heading: number; pitch: number };

function toShape(flat: number[], unit: number): Shape {
  const shape = new Shape();
  for (let i = 0; i < flat.length; i += 2) {
    if (i) shape.lineTo(flat[i] * unit, flat[i + 1] * unit);
    else shape.moveTo(flat[i] * unit, flat[i + 1] * unit);
  }
  return shape;
}

function smooth(value: number, from: number, to: number): number {
  const t = MathUtils.clamp((value - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
}

export function createCityMap({ canvas, labels, venues, data, theme, still, getPosition }: Options): CityMap {
  const colors = MAP_PALETTES[theme];
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setClearColor(colors.background);
  const scene = new Scene();
  const fog = new Fog(colors.background, 1, 10);
  scene.fog = fog;
  const camera = new PerspectiveCamera(35, 1, 0.1, 100);

  scene.add(new HemisphereLight(0xffffff, colors.groundLight, 1.1));
  const sun = new DirectionalLight(0xffffff, 2.2);
  sun.position.set(-3, 5, 2);
  scene.add(sun);

  const metersEast = 111320 * Math.cos((data.origin.lat * Math.PI) / 180);
  const toWorld = ([lng, lat]: LngLat) =>
    new Vector3(((lng - data.origin.lng) * metersEast) / 100, 0, (-(lat - data.origin.lat) * 110940) / 100);

  // 場所の分からない会場の番では、どの会場も指さず全体像を見せる（getView）。道のりは分かる会場どうしをつなぐ
  const known = venues.map((v) => (v ? toWorld(v) : null));
  const firstKnown = known.find((v) => v) ?? new Vector3();
  const stops = known.reduce<Vector3[]>((list, v) => [...list, v ?? list.at(-1) ?? firstKnown], []);

  // ---- 福岡県 ----
  const prefecture = new Group();
  const topMaterial = new MeshLambertMaterial({ color: colors.top });
  const sideMaterial = new MeshLambertMaterial({ color: colors.side });
  const shapes = data.prefecture.map((p) => toShape(p, 0.1));
  const block = new Mesh(new ExtrudeGeometry(shapes, { depth: 26, bevelEnabled: false }), [topMaterial, sideMaterial]);
  block.rotation.x = -Math.PI / 2;
  block.position.y = -26.05;
  prefecture.add(block);
  const border: number[] = [];
  for (const p of data.prefecture) {
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length;
      border.push(p[i] / 10, 0, -p[i + 1] / 10, p[j] / 10, 0, -p[j + 1] / 10);
    }
  }
  const borderMaterial = new LineBasicMaterial({ color: colors.border, transparent: true });
  const borderLines = new LineSegments(new BufferGeometry().setAttribute("position", new Float32BufferAttribute(border, 3)), borderMaterial);
  prefecture.add(borderLines);
  scene.add(prefecture);
  block.geometry.computeBoundingBox();
  const bounds = block.geometry.boundingBox!;
  const overviewTarget = new Vector3((bounds.min.x + bounds.max.x) / 2, 0, -(bounds.min.y + bounds.max.y) / 2);

  // ---- 市内 ----
  const city = new Group();
  const cityMaterials: Material[] = [];
  const cityMaterial = <T extends Material>(material: T) => {
    cityMaterials.push(material);
    return material;
  };
  const addFlat = (polygons: number[][], color: number, y: number) => {
    if (!polygons.length) return;
    const mesh = new Mesh(new ShapeGeometry(polygons.map((p) => toShape(p, 0.01))), cityMaterial(new MeshBasicMaterial({ color })));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    mesh.renderOrder = y * 1000;
    city.add(mesh);
  };
  addFlat([data.land], colors.land, 0);
  addFlat([data.sea], colors.sea, 0.004);
  addFlat(data.islands, colors.land, 0.008);
  addFlat(data.parks, colors.park, 0.008);
  addFlat(data.water, colors.water, 0.012);

  const roadPositions: number[] = [];
  const roadColors: number[] = [];
  for (const [kind, ...p] of data.roads) {
    const half = ROAD_WIDTH[kind] / 2;
    const shade = new Color(colors.roads[kind]);
    for (let i = 0; i + 3 < p.length; i += 2) {
      const [ax, az, bx, bz] = [p[i] / 100, -p[i + 1] / 100, p[i + 2] / 100, -p[i + 3] / 100];
      const length = Math.hypot(bx - ax, bz - az);
      if (!length) continue;
      const nx = (-(bz - az) / length) * half;
      const nz = ((bx - ax) / length) * half;
      const corner = [ax + nx, az + nz, bx + nx, bz + nz, bx - nx, bz - nz, ax - nx, az - nz];
      for (const c of [0, 1, 2, 0, 2, 3]) {
        roadPositions.push(corner[c * 2], 0.016, corner[c * 2 + 1]);
        roadColors.push(shade.r, shade.g, shade.b);
      }
    }
  }
  const roadGeometry = new BufferGeometry();
  roadGeometry.setAttribute("position", new Float32BufferAttribute(roadPositions, 3));
  roadGeometry.setAttribute("color", new Float32BufferAttribute(roadColors, 3));
  const roads = new Mesh(roadGeometry, cityMaterial(new MeshBasicMaterial({ vertexColors: true, side: 2 })));
  roads.renderOrder = 16;
  city.add(roads);

  const count = data.buildings.length / 6;
  const boxGeometry = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const buildings = new InstancedMesh(boxGeometry, cityMaterial(new MeshLambertMaterial({ color: 0xffffff })), count);
  const dummy = new Object3D();
  const tint = new Color();
  const low = new Color(colors.lowBuilding);
  const high = new Color(colors.highBuilding);
  for (let i = 0; i < count; i++) {
    const [x, y, w, d, angle, h] = data.buildings.slice(i * 6, i * 6 + 6);
    dummy.position.set(x / 100, 0, -y / 100);
    dummy.rotation.y = MathUtils.degToRad(angle);
    dummy.scale.set(w / 100, (h / 100) * HEIGHT_SCALE, d / 100);
    dummy.updateMatrix();
    buildings.setMatrixAt(i, dummy.matrix);
    buildings.setColorAt(i, tint.copy(low).lerp(high, Math.min(1, h / 67) + ((i * 7) % 5) * 0.0375));
  }
  buildings.frustumCulled = false;
  buildings.renderOrder = 20;
  city.add(buildings);
  scene.add(city);

  // ---- 会場と道のり ----
  const route = new Group();
  const accent = new MeshBasicMaterial({ color: colors.accent });
  const visitedHead = new MeshBasicMaterial({ color: colors.visited });
  const waiting = new MeshBasicMaterial({ color: colors.waiting });
  // 引いた全体像でも道のりが見えるよう、線を太らせる
  const extraWidth = { value: 0 };
  const lineMaterial = new MeshBasicMaterial({ color: colors.accent });
  lineMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.extraWidth = extraWidth;
    shader.vertexShader = `uniform float extraWidth;\n${shader.vertexShader}`.replace(
      "#include <begin_vertex>",
      "vec3 transformed = position + normal * extraWidth;"
    );
  };
  const poleGeometry = new CylinderGeometry(0.022, 0.022, PIN_HEIGHT, 8).translate(0, PIN_HEIGHT / 2, 0);
  const headGeometry = new SphereGeometry(0.1, 20, 14).translate(0, PIN_HEIGHT, 0);
  const pins = stops.map((p, i) => {
    const pin = new Group();
    const pole = new Mesh(poleGeometry, waiting);
    const head = new Mesh(headGeometry, waiting);
    pin.add(pole, head);
    pin.position.copy(p);
    pin.visible = Boolean(known[i]);
    route.add(pin);
    return { pin, pole, head };
  });

  const legs = stops.slice(1).map((to, i) => {
    const from = stops[i];
    const trip = from.distanceTo(to);
    if (trip < 0.05) return null;
    const middle = from.clone().add(to).multiplyScalar(0.5).setY(Math.max(0.9, trip * 0.42));
    const curve = new QuadraticBezierCurve3(from.clone().setY(0.03), middle, to.clone().setY(0.03));
    const line = new Mesh(new TubeGeometry(curve, 96, 0.035, 8), lineMaterial);
    route.add(line);
    return { curve, line };
  });

  const runner = new Mesh(new SphereGeometry(0.13, 20, 14), new MeshBasicMaterial({ color: colors.runner }));
  const glow = new PointLight(colors.accent, 0, 0, 1.6);
  const rippleMaterial = new MeshBasicMaterial({ color: colors.accent, transparent: true, side: 2, depthWrite: false });
  const ripple = new Mesh(new RingGeometry(0.93, 1, 64), rippleMaterial);
  ripple.rotation.x = -Math.PI / 2;
  route.add(runner, glow, ripple);
  scene.add(route);

  // 県全体では会場が点になるため、市の場所を1本の光の柱で示す
  const beaconMaterial = new MeshBasicMaterial({ color: colors.accent, transparent: true, fog: false });
  const beacon = new Mesh(new CylinderGeometry(0.004, 0.004, 0.13, 12).translate(0, 0.065, 0), beaconMaterial);
  beacon.position.copy(stops[0]);
  const beaconRing = new Mesh(new RingGeometry(0.92, 1, 64), beaconMaterial);
  beaconRing.rotation.x = -Math.PI / 2;
  beaconRing.position.copy(stops[0]).setY(1);
  scene.add(beacon, beaconRing);

  // ---- 視点 ----
  let width = 1;
  let height = 1;
  let phone = false;
  let overview: View = { target: new Vector3(), distance: 100, heading: 0, pitch: 48 };

  function stopView(i: number): View {
    if (!known[i]) return overview;
    return { target: stops[i], distance: VENUE_DISTANCE * (phone ? 1.75 : 1), heading: -28 + i * 24, pitch: 36 };
  }

  const pinSize = (distance: number) => Math.max(1, Math.pow(distance / VENUE_DISTANCE, 0.75)) * (phone ? 0.72 : 1);

  // すべてのピンが、文字とメニューを避けた範囲に収まる一番近い視点を探す
  function findOverview(): View {
    const pitch = phone ? 56 : 48;
    const [left, right, top, bottom] = phone ? [0.09, 0.91, 0.2, 0.56] : [0.36, 0.95, 0.2, 0.9];
    const [shiftX, shiftY] = phone ? [0, -0.13] : [0.17, 0];
    const tan = Math.tan(MathUtils.degToRad(camera.fov / 2));
    const [cosP, sinP] = [Math.cos(MathUtils.degToRad(pitch)), Math.sin(MathUtils.degToRad(pitch))];
    const venuesOnly = stops.filter((_, i) => known[i]);
    let best: View | null = null;
    for (const heading of phone ? [0, -20, 20, -35, 35, -50, 50] : [0, -12, 12]) {
      const [cosH, sinH] = [Math.cos(MathUtils.degToRad(heading)), Math.sin(MathUtils.degToRad(heading))];
      const across = venuesOnly.map((p) => p.x * cosH - p.z * sinH);
      const along = venuesOnly.map((p) => p.x * sinH + p.z * cosH);
      const [a0, a1] = [Math.min(...across), Math.max(...across)];
      const [b0, b1] = [Math.min(...along), Math.max(...along)];
      for (let distance = 14; distance < 400 && (!best || distance < best.distance); distance *= 1.03) {
        const pin = PIN_HEIGHT * pinSize(distance);
        // 画面の範囲の中央に来るよう、見る位置をずらす
        const a = (a0 + a1) / 2 - ((left + right) / 2 - 0.5 - shiftX) * 2 * distance * tan * camera.aspect;
        const b = (b0 + b1) / 2 - (((top + bottom) / 2 - 0.5 - shiftY) * 2 * distance * tan + (pin * cosP) / 2) / sinP;
        const fits = venuesOnly.every((_, i) =>
          [0, pin].every((y) => {
            const [u, v] = [across[i] - a, along[i] - b];
            const depth = distance - v * cosP - y * sinP;
            const x = 0.5 + shiftX + u / (depth * tan * camera.aspect) / 2;
            const z = 0.5 + shiftY + (v * sinP - y * cosP) / (depth * tan) / 2;
            return depth > 0 && x > left && x < right && z > top && z < bottom;
          })
        );
        if (!fits) continue;
        best = { target: new Vector3(a * cosH + b * sinH, 0, -a * sinH + b * cosH), distance, heading, pitch };
        break;
      }
    }
    return best ?? overview;
  }

  // 近いほうの回り方
  const turnTo = (from: number, to: number) => ((((to - from) % 360) + 540) % 360) - 180;

  function getView(position: number): View {
    if (still) return overview;
    if (position < 1) {
      const to = stopView(0);
      const from = OVERVIEW_DISTANCE * (phone ? 1.5 : 1);
      const distance = from * Math.pow(to.distance / from, position);
      const near = 1 - (distance - to.distance) / (from - to.distance);
      return {
        target: overviewTarget.clone().lerp(to.target, near),
        distance,
        heading: MathUtils.lerp(18, to.heading, position),
        pitch: MathUtils.lerp(52, to.pitch, smooth(position, 0.4, 1)),
      };
    }
    const i = Math.min(stops.length - 1, Math.floor(position) - 1);
    const from = stopView(i);
    if (i === stops.length - 1) {
      const out = Math.min(1, position - stops.length);
      const distance = from.distance * Math.pow(overview.distance / from.distance, out);
      const gap = overview.distance - from.distance;
      const far = gap ? (distance - from.distance) / gap : out;
      return {
        target: from.target.clone().lerp(overview.target, far),
        distance,
        heading: from.heading + turnTo(from.heading, overview.heading) * out,
        pitch: MathUtils.lerp(from.pitch, overview.pitch, out),
      };
    }
    const to = stopView(i + 1);
    const u = position - 1 - i;
    const trip = from.target.distanceTo(to.target);
    const base = from.distance * Math.pow(to.distance / from.distance, u);
    const lift = Math.max(0, trip * 1.15 - base) * Math.sin(Math.PI * u);
    return {
      target: from.target.clone().lerp(to.target, u),
      distance: base + lift,
      heading: from.heading + turnTo(from.heading, to.heading) * u,
      pitch: MathUtils.lerp(from.pitch, to.pitch, u) + Math.min(12, lift * 0.6),
    };
  }

  function placeLabels(position: number, distance: number, whole: boolean) {
    const placed: { x: number; y: number }[] = [];
    const reached = whole ? -1 : Math.round(position) - 1;
    // いまの会場、近い順に置き、先に置いた文字と重なるものは出さない。全体像では上に積んですべて出す
    const order = stops.map((_, i) => i).sort((a, b) => Math.abs(a - reached) - Math.abs(b - reached) || b - a);
    const point = new Vector3();
    for (const i of order) {
      const label = labels[i];
      if (!label) continue;
      point.copy(stops[i]).setY(PIN_HEIGHT * pins[i].pin.scale.y + 0.2);
      const depth = point.distanceTo(camera.position);
      point.project(camera);
      const x = (point.x * 0.5 + 0.5) * width;
      let y = (-point.y * 0.5 + 0.5) * height;
      if (whole) while (placed.some((p) => Math.abs(p.x - x) < 66 && Math.abs(p.y - y) < 27)) y -= 3;
      const inside = point.z < 1 && x > 20 && x < width - 20 && y > 70 && y < height - 20;
      const free = whole || placed.every((p) => Math.abs(p.x - x) > 74 || Math.abs(p.y - y) > 34);
      const show = Boolean(known[i]) && inside && free && (whole || distance < 160) && depth < distance * 3.2;
      label.style.transform = `translate(-50%,-100%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      label.style.opacity = show ? "1" : "0";
      label.classList.toggle("on", i === reached);
      if (show) placed.push({ x, y });
    }
  }

  let position = still ? stops.length : getPosition();
  let previous = 0;
  let frame = 0;

  function render(time: number) {
    const elapsed = Math.min(0.1, (time - previous) / 1000);
    previous = time;
    if (!still) position += (getPosition() - position) * (1 - Math.exp(-elapsed * 7));

    const view = getView(position);
    const { distance } = view;
    // 1件目に着くまで（県の地図から降りる間）だけ、市内と県の表示を切り替える
    const descending = !still && position < 1;
    const out = still ? 1 : MathUtils.clamp(position - stops.length, 0, 1);
    // いまの会場の場所が分かる度合い。分からない会場の番では、動く点と波紋を消す
    const at = MathUtils.clamp(position - 1, 0, stops.length - 1);
    const index = Math.floor(at);
    const placed = MathUtils.lerp(Number(Boolean(known[index])), Number(Boolean(known[Math.ceil(at)])), at - index);
    const shown = placed * (1 - out);
    const pitch = MathUtils.degToRad(view.pitch);
    const heading = MathUtils.degToRad(view.heading);
    camera.position.set(
      view.target.x + Math.sin(heading) * Math.cos(pitch) * distance,
      view.target.y + Math.sin(pitch) * distance,
      view.target.z + Math.cos(heading) * Math.cos(pitch) * distance
    );
    camera.near = distance * 0.05;
    camera.far = distance * 9;
    camera.lookAt(view.target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    fog.near = distance * 1.5;
    fog.far = distance * 6;

    const cityOpacity = descending ? 1 - smooth(distance, 90, 260) : 1;
    city.visible = cityOpacity > 0;
    for (const m of cityMaterials) {
      m.opacity = cityOpacity;
      m.transparent = cityOpacity < 1;
    }
    buildings.scale.y = descending ? Math.max(0.001, 1 - smooth(distance, 32, 110)) : 1;
    borderMaterial.opacity = descending ? smooth(distance, 40, 300) : 0;
    prefecture.visible = descending;

    // 市内の印は、引いた画面でも見える大きさを保つ
    // スマホは上のメニューに日付が隠れないよう、ピンを低くする
    const size = pinSize(distance) / (phone ? 0.72 : 1);
    route.visible = !descending || distance < 200;
    extraWidth.value = (1 - shown) * distance * 0.0016;
    pins.forEach(({ pin, pole, head }, i) => {
      const visited = still || position >= i + 0.95;
      pole.material = visited ? accent : waiting;
      head.material = visited ? visitedHead : waiting;
      pin.scale.setScalar(pinSize(distance));
    });
    legs.forEach((leg, i) => {
      if (!leg) return;
      const done = MathUtils.clamp(position - 1 - i, 0, 1);
      leg.line.visible = done > 0;
      leg.line.geometry.setDrawRange(0, Math.round(done * 96) * 48);
    });

    const leg = legs[index];
    if (leg && at > index) leg.curve.getPoint(at - index, runner.position);
    else runner.position.copy(stops[index]).setY(0.05);
    runner.scale.setScalar(size * shown);
    runner.visible = shown > 0 && position > 0.9;
    glow.position.copy(runner.position).setY(runner.position.y + 0.9);
    glow.intensity = still ? 0 : smooth(position, 0.85, 1) * 9 * shown;
    const beat = (time / 2200) % 1;
    ripple.visible = shown > 0 && position > 0.9;
    ripple.position.copy(runner.position).setY(0.03);
    ripple.scale.setScalar((0.2 + beat * 1.5) * size);
    rippleMaterial.opacity = (1 - beat) * 0.9 * shown;

    beaconMaterial.opacity = descending ? smooth(distance, 60, 400) : 0;
    beacon.visible = beaconRing.visible = beaconMaterial.opacity > 0;
    beacon.scale.setScalar(distance);
    beaconRing.scale.setScalar(distance * (0.006 + (still ? 0 : beat) * 0.03));

    placeLabels(position, distance, out > 0.6 || (position >= 0.9 && placed < 0.3));
    renderer.render(scene, camera);
    if (!still) frame = requestAnimationFrame(render);
  }

  function resize() {
    width = canvas.clientWidth || 1;
    height = canvas.clientHeight || 1;
    phone = window.innerWidth <= PHONE_WIDTH;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, phone ? 1.75 : 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // パソコンは左、スマホは下に文字があるため、中心をずらす
    camera.setViewOffset(width, height, phone ? 0 : -width * 0.17, phone ? height * 0.13 : 0, width, height);
    overview = findOverview();
    if (still) render(performance.now());
  }
  resize();

  return {
    start() {
      if (frame || still) return;
      previous = performance.now();
      frame = requestAnimationFrame(render);
    },
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    },
    resize,
    dispose() {
      cancelAnimationFrame(frame);
      scene.traverse((o) => {
        if (o instanceof Mesh || o instanceof LineSegments) {
          o.geometry.dispose();
          for (const m of [o.material].flat() as Material[]) m.dispose();
        }
      });
      buildings.dispose();
      renderer.dispose();
    },
  };
}
