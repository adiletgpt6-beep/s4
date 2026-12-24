/**
 * The journey through the valley. Its clock is the page itself: `m` counts the screens the guest
 * has scrolled since the valley appeared, so everything here plays forwards and backwards.
 */
import * as T from "three";
import { pieces } from "../components/frame";
import { line } from "../lib/line";
import { dome } from "./dome";
import { grain } from "./grain";
import { air } from "./light";
import { unpack } from "./pack";
import { clamp, PLAN, span } from "./plan";
import { ride, road } from "./ride";
import { dust, fireflies, fireworks, forget, glitter, halos, petals } from "./sparks";
import { balloons, board, date, doves, lanterns, sign, silks } from "./wonders";
import { build, vec } from "./world";

const soft = (v: number, a: number, b: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * t * (t * (t * 6 - 15) + 10);
};
const [R0, R1] = PLAN.ring,
  [D0, D1] = PLAN.date,
  STOPS = PLAN.stops,
  [H0, H1] = PLAN.house,
  [S0, S1] = PLAN.silk;
const LAST = STOPS[4][1];

/** The hour of the day at every moment: golden, pink, then night. */
const day = line(
  [-1, 1, 2.6, STOPS[0][0], STOPS[1][0], STOPS[2][0], STOPS[3][0] - 0.3, STOPS[3][0], STOPS[4][0], 12],
  [0, 0.02, 0.1, 0.16, 0.32, 0.55, 0.74, 0.86, 1, 1.001],
);

/** Where the camera stands, what it looks at, and how far the picture is moved up and to the left. */
type Pose = { eye: T.Vector3; at: T.Vector3; shift: number; side: number };
const pose = (): Pose => ({ eye: new T.Vector3(), at: new T.Vector3(), shift: 0, side: 0 });

/** Count on after every new export: guests keep the files of the valley for a day. */
const EDITION = 1;

export type Voyage = Awaited<ReturnType<typeof embark>>;
export async function embark(o: {
  canvas: HTMLCanvasElement;
  signal: AbortSignal;
  strong: boolean;
  colors: string[];
  /** 18.09.2027 */
  date: string;
}) {
  const alive = () => {
    if (o.signal.aborted) throw new DOMException("", "AbortError");
  };
  const rest = pieces(o.signal);
  /** Unpacked beside the page where the browser can do it: these pictures are two million points each. */
  async function picture(name: string) {
    const url = `/valley/${name}.webp?${EDITION}`;
    let source: ImageBitmap | HTMLImageElement;
    if ("createImageBitmap" in window) {
      const answer = await fetch(url, { signal: o.signal });
      if (!answer.ok) throw new Error(name);
      source = await createImageBitmap(await answer.blob());
    } else {
      source = new Image();
      source.src = url;
      await source.decode();
    }
    const t = new T.Texture(source);
    // Both kinds of pictures come with their first line on top, see `uv` of the ground in world.ts.
    t.flipY = false;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  }
  const [pack, evening, dark] = await Promise.all([
    unpack("/valley/world.bin?" + EDITION, o.signal),
    picture("ground-evening"),
    picture("ground-night"),
  ]);
  alive();
  const { book } = pack;

  const renderer = new T.WebGLRenderer({
    canvas: o.canvas,
    antialias: true,
    alpha: false,
    stencil: false,
    powerPreference: "high-performance",
  });
  // The light is baked in screen colours: nothing may change them on the way.
  renderer.outputColorSpace = T.LinearSRGBColorSpace;
  renderer.autoClear = false;
  // Asking for the mistakes of a program makes the page wait for the graphics chip.
  renderer.debug.checkShaderErrors = false;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(61, 0.46, 0.3, 2600),
    detail = grain(renderer, o.strong ? 1024 : 512),
    world = await build(pack, o.strong, [evening, dark, detail.texture], rest),
    track = road(book.road),
    sky = dome(o.strong);
  scene.matrixAutoUpdate = false;
  scene.add(sky.mesh, world.root);

  const car = ride(pack, world),
    lamps = halos(book.glows),
    flies = fireflies(o.strong ? 90 : 50),
    rain = petals(o.strong ? 130 : 70),
    trail = dust(46),
    gold = glitter(o.strong ? 150 : 80),
    fleet = balloons(world),
    lights = lanterns(pack, world, o.strong ? 90 : 48),
    figures = date(book),
    cloth = silks(o.colors),
    birds = doves(o.strong ? 9 : 6),
    easel = board(book.board),
    show = fireworks(o.strong ? 230 : 130);
  await rest();
  scene.add(car.group, lamps.points, flies.points, rain.mesh, trail.points, fleet.group, lights.group, figures.group, cloth.group, birds.mesh, easel.mesh, show.group, gold.points);
  car.write(o.date);

  // The date hangs over the straight part of the road.
  const DATE = 51,
    spot = new T.Vector3();
  track.at(DATE, spot);
  figures.group.position.set(spot.x, spot.y + 4.3, spot.z);
  const { at: bar } = book.places.silk;
  cloth.group.position.set(bar[0], bar[1], bar[2]);

  // The name over the gate, and once more on the front of the house.
  const gate = vec(book.places.gate.at),
    house = vec(book.places.villa.at),
    name = sign(),
    arch = name.arch,
    front = name.mesh.clone();
  arch.position.copy(gate);
  arch.rotation.y = book.places.gate.turn;
  front.position.set(house.x, house.y + 4.42, house.z + 0.3);
  front.scale.setScalar(1.05);
  scene.add(arch, front);

  // The entrance: two leaves, and the light behind them.
  const leaves = [-1, 1].map((side) => {
    const leaf = world.sets.doors.group.clone();
    leaf.position.set(house.x + side * 1.06, house.y + 0.19, house.z - 0.42);
    leaf.scale.x = -side;
    scene.add(leaf);
    return leaf;
  });
  const welcome = name.glow;
  welcome.position.set(house.x, house.y + 0.17, house.z - 0.3);
  name.room.position.set(house.x, house.y + 0.17, house.z - 0.5);
  scene.add(welcome, name.room);

  // ---- The camera -------------------------------------------------------------------------------
  const ring = vec(book.places.wreath.at),
    views = book.views.map(vec),
    stages = ["welcome", "ceremony", "dinner", "concert", "cake"].map((k) => vec(book.places[k].at)),
    marks = views.map((v) => track.near(v.x, v.z));
  let aspect = 0.46,
    wide = 0.27,
    high = 0.589,
    /** A low screen: words and things have to share less height. */
    low = 0,
    /** A phone turned sideways: the card stands beside the scene, not under it. */
    beside = 0;
  /** How far to stand so that something of w × h metres takes this part of the screen. */
  const away = (w: number, h: number, part = 0.9, tall = 0.6) => Math.max(w / 2 / part / wide, h / 2 / tall / high);
  const parked = marks.map((s) => s + 12.5),
    home = track.length - 1.5;
  /** Where on the road the car is. It leaves a stop before the camera does and always stays ahead of it. */
  const way: [number, number][] = [
    [-1, 5],
    [0.3, 8],
    [0.98, 33],
    [D0, 43],
    [D1, 48.5],
  ];
  STOPS.forEach(([from, till], k) => {
    const [m, s] = way[way.length - 1];
    way.push([(m + from) / 2, s + (parked[k] - s) * 0.62], [from, parked[k]], [till, parked[k] + (k === 4 ? 1.5 : 2.5)]);
  });
  way.push([PLAN.gate, track.length - 17], [H0 - 0.1, home], [12, home + 0.01]);
  const drive = line(
    way.map(([m]) => m),
    way.map(([, s]) => s),
  );
  const v = new T.Vector3(),
    w = new T.Vector3();
  const chase = (p: Pose, m: number) => {
    const s = drive(m);
    track.at(s - 9.2, p.eye);
    p.eye.y += 3.5;
    track.at(s + 8.5, p.at);
    p.at.y += 1.5;
    p.shift = p.side = 0;
  };
  type Shot = (p: Pose, m: number) => void;
  // [the shot is alone on the screen from, to, what it shows]
  const shots: [number, number, Shot][] = [
    [
      -9,
      -0.55,
      (p, m) => {
        const k = clamp((m + 0.9) / 1.1);
        p.eye.set(5 - 4 * k, 31 - 9 * k, 40 - 6 * k);
        p.at.set(0, 13 - 3 * k, -40);
        p.shift = p.side = 0;
      },
    ],
    [
      R0,
      R1,
      (p, m) => {
        const k = span(m, R0 - 0.2, R1);
        p.eye.set(0.5 * Math.sin((k - 0.4) * 2.4), ring.y + 0.42 - 0.3 * k, ring.z + away(4.1, 4.3, 0.97, 0.6) + 0.7 - 1.2 * k);
        p.at.set(0, ring.y + 0.04, ring.z);
        p.shift = 0.06;
        p.side = 0;
      },
    ],
    [D0 - 0.06, D1, chase],
    ...STOPS.map(([a, b], k): [number, number, Shot] => [
      a,
      b,
      (p, m) => {
        // The camera drifts around the set while its words are being read.
        const t = clamp((m - a + 0.3) / (b - a + 0.6)) - 0.5,
          turn = t * (k % 2 ? -0.24 : 0.24);
        v.subVectors(views[k], stages[k]);
        const far = Math.max(away(7, 4.2, 0.94, 0.5), 11);
        v.y = 0;
        v.setLength(far - 1.2 * t).applyAxisAngle(w.set(0, 1, 0), turn);
        p.eye.addVectors(stages[k], v);
        p.eye.y = stages[k].y + 2.5 - 0.5 * t;
        p.at.copy(stages[k]).y += 1.75;
        p.shift = 0.115 - 0.075 * beside;
        p.side = 0.17 * beside;
      },
    ]),
    [
      PLAN.gate - 0.06,
      PLAN.gate + 0.04,
      (p, m) => {
        // Under the sign.
        const k = (m - PLAN.gate) * 9;
        v.set(Math.sin(arch.rotation.y), 0, Math.cos(arch.rotation.y));
        p.eye.copy(gate).addScaledVector(v, away(7, 5, 0.98, 0.5) - 1.5 - k);
        p.eye.y = gate.y + 2.5;
        p.at.copy(gate);
        p.at.y += 3.3;
        p.shift = 0.02;
        p.side = 0;
      },
    ],
    [
      H0 - 0.05,
      H1,
      (p, m) => {
        const k = span(m, H0 - 0.3, H1);
        p.eye.set(-1.6 + 1.9 * k, house.y + 3.5 - 0.7 * k, house.z + 29 - 5 * k);
        p.at.set(house.x, house.y + 3.5 - 0.4 * k, house.z);
        // Above the card there is the house, and above the house the sky for the fireworks.
        p.shift = 0.02 + 0.075 * span(m, H0, H0 + 0.25) * (1 - beside);
        p.side = 0.24 * beside * span(m, H0 - 0.15, H0 + 0.25);
      },
    ],
    [
      S0,
      S1,
      (p, m) => {
        const k = clamp((m - S0 + 0.2) / (S1 - S0 + 0.4));
        p.eye.set(bar[0] + 1.3 - 2.6 * k, bar[1] + 2.3, bar[2] + away(5.1, 5.9, 0.97, 0.62 - 0.08 * low) - 0.6 * k);
        p.at.set(bar[0], bar[1] + 2.75, bar[2]);
        p.shift = 0.06 - 0.037 * low;
        p.side = 0;
      },
    ],
    [
      S1 + 0.55,
      99,
      (p, m) => {
        // Up over the roof, to the moon and the lanterns.
        const k = span(m, S1, S1 + 1.6);
        p.eye.set(bar[0] + 9 + 3 * k, house.y + 7.5 + 5 * k, house.z + 41 - 7 * k);
        // Then a little down again, so that the moon stands above the form and not behind it.
        p.at.copy(p.eye).add(v.set(0.17, 0.27 + 0.06 * k - 0.21 * span(m, PLAN.end + 0.4, PLAN.end + 1.4), -1));
        p.shift = p.side = 0;
      },
    ],
  ];
  const A = pose(),
    B = pose(),
    P = pose();
  const mixed = (a: Pose, b: Pose, k: number, out: Pose) => {
    out.eye.lerpVectors(a.eye, b.eye, k);
    out.at.lerpVectors(a.at, b.at, k);
    out.shift = a.shift + (b.shift - a.shift) * k;
    out.side = a.side + (b.side - a.side) * k;
  };
  function frame(m: number) {
    let i = shots.findIndex(([, to]) => m <= to);
    if (i < 0) i = shots.length - 1;
    const [from, , now] = shots[i];
    if (m >= from || !i) return now(P, m);
    // Between two stops of the day the camera follows the car.
    const start = shots[i - 1][1],
      k = (m - start) / (from - start);
    shots[i - 1][2](A, m);
    now(B, m);
    if (start >= D1 && from <= STOPS[4][0]) {
      chase(P, m);
      const near = 0.5 - 0.5 * Math.cos(k * Math.PI * 2);
      mixed(A, B, soft(k, 0.1, 0.9), A);
      mixed(A, P, near * (start === D1 ? 0.7 : 0.82), P);
    } else mixed(A, B, start === R1 ? k * k * (3 - 2 * k) : soft(k, 0, 1), P);
  }

  // ---- One picture ------------------------------------------------------------------------------
  let W = 0,
    H = 0,
    dots = 0,
    lean = { x: 0, y: 0 },
    hidden = 0,
    last = 0,
    puffed = 0;
  const ahead = new T.Vector3(),
    unit = new T.Vector3(),
    hoop = { x: 0, y: 0, size: 0 },
    disc = { x: 0, y: 0, size: 0 };
  const units = [lamps.uniforms, flies.uniforms, trail.uniforms, lights.uniforms];
  function size(width: number, height: number, density: number) {
    const same = W === width && H === height;
    if (same && dots === density) return;
    W = width;
    H = height;
    dots = density;
    renderer.setPixelRatio(density);
    renderer.setSize(width, height, false);
    sky.size(Math.round(width * density), Math.round(height * density));
    gold.uniforms.size.value = height * density;
    if (!same) arrange();
    for (const u of units) u.scale.value = (height * density) / 2 / high;
  }
  /** Everything that depends on the shape of the screen. */
  function arrange() {
    aspect = W / H;
    // A phone held upright sees a tall picture, a wide window gets a calmer lens.
    camera.fov = 61 - 24 * clamp((aspect - 0.62) / 0.7);
    camera.aspect = aspect;
    low = clamp((aspect - 0.47) / 0.09);
    beside = clamp((aspect - 1.05) / 0.25);
    high = Math.tan((camera.fov * Math.PI) / 360);
    wide = high * aspect;
    // The date is as wide as the screen allows at the moment when the car is nearest to it.
    figures.write(o.date, aspect < 0.95);
    frame(D1);
    track.at(DATE, spot);
    // It stands in the middle of that picture, although the road turns there.
    unit.subVectors(P.at, P.eye);
    const far = (spot.z - P.eye.z) / unit.z,
      grown = Math.min(1.9, (2 * wide * far * unit.length() * 0.84) / figures.size.w, (2 * high * far * unit.length() * 0.3) / figures.size.h);
    figures.group.scale.setScalar(grown);
    figures.group.position.set(P.eye.x + unit.x * far, spot.y + 4.3 - 1.6 * low, spot.z);
    // Trees in front of a stop or in the way of the camera are taken away.
    const looks: [number, number, number, number, number][] = [];
    for (let m = -0.3; m < PLAN.end + 1.2; m += 0.03) {
      frame(m);
      const stop = STOPS.some(([a, b]) => m > a - 0.12 && m < b + 0.05) || (m > S0 && m < S1) || m > S1 + 0.55;
      looks.push([P.eye.x, P.eye.z, P.at.x, P.at.z, stop ? 3.1 : 0.9]);
    }
    // Behind the set table the evening sky stays open.
    const table = stages[2],
      lane = [table.x - views[2].x, table.z - views[2].z],
      deep = Math.hypot(lane[0], lane[1]),
      open = (x: number, z: number) => {
        const dx = x - table.x,
          dz = z - table.z,
          along = (dx * lane[0] + dz * lane[1]) / deep;
        return along > 0 && along < 20 && Math.abs(dx * lane[1] - dz * lane[0]) / deep < 3.6 + along * 0.2;
      };
    world.clear((x, z, r) =>
      open(x, z) || looks.some(([ex, ez, ax, az, end]) => {
        const dx = ax - ex,
          dz = az - ez,
          all = dx * dx + dz * dz,
          t = ((x - ex) * dx + (z - ez) * dz) / all;
        if (t > 1 - (end > 1 ? 3.4 / Math.sqrt(all) : 0)) return false;
        const k = Math.max(0, t);
        return Math.hypot(x - ex - dx * k, z - ez - dz * k) < r + 0.35 + end * k;
      }),
    );
  }
  function draw(m: number, now: number) {
    const time = now,
      dt = Math.min(0.1, time - last);
    last = time;
    const hour = day(m);
    air.time.value = time % 3600;
    air.night.value = span(hour, 0.6, 0.88);
    air.dusk.value = span(hour, 0.3, 0.6) * (1 - span(hour, 0.72, 0.95));
    sky.turn(hour);

    // The valley grows out of the page.
    air.front.value = 44 - 330 * clamp((m + 1.16) / 1.2) ** 1.5;
    const s = drive(m);
    track.at(s, spot);
    // Lamps wake up as the car comes near; in front of the house all at once.
    air.wake.value = Math.min(spot.z - 16, m > PLAN.gate ? -140 - 60 * span(m, PLAN.gate, H0 - 0.05) : 0);
    if (m < LAST) air.wake.value = Math.min(air.wake.value, spot.z - 26);

    frame(m);
    // The wind and the hand of the guest move the camera a little.
    unit.subVectors(P.at, P.eye);
    const far = unit.length();
    unit.normalize();
    ahead.copy(unit);
    v.crossVectors(unit, w.set(0, 1, 0)).normalize();
    P.eye.addScaledVector(v, lean.x * Math.min(1.6, far * 0.06) + 0.03 * Math.sin(time * 0.6));
    P.eye.y += lean.y * Math.min(0.8, far * 0.03) + 0.03 * Math.sin(time * 0.83 + 1);
    P.eye.y = Math.max(P.eye.y, world.height(P.eye.x, P.eye.z) + 1.1);
    camera.position.copy(P.eye);
    camera.lookAt(P.at);
    camera.setViewOffset(W, H, P.side * W, (P.shift + hidden / 2) * H, W, H);
    camera.updateMatrixWorld();

    // The wreath opens its roses.
    const born = clamp((m + 0.35) / 0.55),
      wreath = world.sets.wreath;
    wreath.group.visible = born > 0 && m < 1.9;
    wreath.bloom.value = born >= 1 ? 1 : 1 - 2 ** (-7 * born) * Math.cos(born * 7);
    wreath.group.scale.setScalar(0.55 + 0.45 * span(born, 0, 0.7));
    wreath.group.rotation.z = 0.5 * (1 - span(born, 0, 1)) + 0.02 * Math.sin(time * 0.7);
    wreath.group.position.y = ring.y + 0.04 * Math.sin(time * 0.9);

    car.drive(track, s, time, span(hour, 0.55, 0.8));
    car.light.low.value.copy(sky.colors[0]).lerp(sky.colors[1], 0.35);
    car.light.top.value.copy(sky.colors[2]).lerp(sky.colors[3], 0.5);
    car.light.lamp.value.setRGB(1, 0.62, 0.3).multiplyScalar(0.34 * air.night.value * (0.4 + 0.6 * span(spot.z, -150, -176)));
    if (Math.abs(s - puffed) > 0.55) {
      puffed = s;
      track.at(s - 1.9, v);
      trail.puff(v, air.time.value);
    }

    // The golden date.
    figures.group.visible = m > D0 - 0.3 && m < STOPS[0][0];
    if (figures.group.visible) figures.fall(clamp((m - D0 + 0.12) / 0.42));

    birds.mesh.visible = hour < 0.9;
    birds.uniforms.power.value = 1 - span(hour, 0.6, 0.88);
    v.copy(ahead).setY(0).normalize();
    birds.uniforms.center.value.copy(P.eye).addScaledVector(v, 27);
    birds.uniforms.center.value.y += 5.6;
    fleet.group.visible = m > -1.2;
    fleet.drift(time);
    rain.uniforms.eye.value.copy(P.eye);
    rain.uniforms.gust.value = m * 2.2;
    rain.uniforms.power.value = span(m, -0.3, 0.3) * (1 - 0.55 * air.night.value);
    flies.uniforms.eye.value.copy(P.eye);
    flies.uniforms.power.value = air.night.value * (1 - 0.6 * span(m, S1, S1 + 0.6));
    flies.points.visible = flies.uniforms.power.value > 0.01;
    lights.group.visible = m > S1 - 0.1;
    lights.uniforms.power.value = span(m, S1 - 0.05, S1 + 0.9);
    lamps.uniforms.glow.value = span(hour, 0.42, 0.7);

    // The gate, the doors and the silk.
    name.uniforms.power.value = span(m, PLAN.gate - 0.34, PLAN.gate - 0.1);
    arch.visible = m > LAST - 0.6 && m < S0;
    front.visible = m > LAST;
    const open = soft(m, H0 - 0.1, H0 + 0.34);
    leaves.forEach((leaf, i) => {
      leaf.rotation.y = (i ? 1 : -1) * open * 1.62;
      leaf.visible = m > LAST;
    });
    welcome.power(open, time);
    cloth.group.visible = m > H1 - 0.1 && m < S1 + 0.7;
    cloth.open(clamp((m - S0 + 0.2) / 0.42));

    gold.play(air.time.value);
    const busy = show.play(air.time.value, (H * dots) / 2 / high);
    world.cull(P.eye, ahead);
    world.sets.lamps.group.position.y = -4.5 * (1 - span(m, -0.95, -0.5));
    world.sets.farms.group.position.y = -9 * (1 - span(m, -0.85, -0.45));
    // The buildings rise one after another, the nearest first.
    ["welcome", "ceremony", "dinner", "concert", "cake", "gate", "silk", "villa"].forEach((k, i) => {
      const { group } = world.sets[k],
        up = span(m, -1.1 + i * 0.07, -0.75 + i * 0.07);
      group.visible = up > 0.02;
      group.scale.y = Math.max(0.02, up);
    });

    renderer.clear();
    sky.paint(renderer, camera, 0.062 + 0.03 * span(m, S1, S1 + 1));
    renderer.render(scene, camera);
    // The place of the wreath on the screen, for the words inside it.
    v.set(ring.x, wreath.group.position.y, ring.z).project(camera);
    hoop.x = (v.x * 0.5 + 0.5) * W;
    hoop.y = (0.5 - v.y * 0.5) * H;
    hoop.size = H / 2 / high / Math.max(0.2, camera.position.z - ring.z);
    disc.x = (sky.moon.x * 0.5 + 0.5) * W;
    disc.y = (0.5 - sky.moon.y * 0.5) * H;
    disc.size = sky.moon.z * H;
    return { hour, busy, ring: hoop, moon: disc };
  }

  // ---- Everything is sent to the graphics chip piece by piece, before the guest arrives ----------
  size(390, 844, 1);
  await renderer.compileAsync(scene, camera).catch(() => {});
  for (const ground of [evening, dark]) {
    await rest();
    renderer.initTexture(ground);
  }
  await rest();
  draw(0.5, 0);
  await rest();
  const things: T.Object3D[] = [];
  scene.traverse((x) => {
    if ((x as T.Mesh).isMesh || (x as T.Points).isPoints) things.push(x);
  });
  const drop = new T.WebGLRenderTarget(2, 2),
    seen = things.map((x) => [x.visible, x.frustumCulled] as const);
  const parents = new Set<T.Object3D>();
  things.forEach((x) => {
    x.visible = false;
    x.frustumCulled = false;
    for (let p = x.parent; p; p = p.parent) parents.add(p);
  });
  const shown = [...parents].map((p) => [p, p.visible] as const);
  shown.forEach(([p]) => (p.visible = true));
  for (const x of things) {
    x.visible = true;
    renderer.setRenderTarget(drop);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    x.visible = false;
    await rest();
  }
  things.forEach((x, i) => {
    [x.visible, x.frustumCulled] = seen[i];
  });
  shown.forEach(([p, on]) => (p.visible = on));
  drop.dispose();

  const point = new T.Vector2(),
    from = new T.Vector3(),
    goal = new T.Vector3(),
    right = new T.Vector3();
  return {
    size,
    draw,
    /** The words that are written in the valley: in the language of the guest. */
    write(venue: string, hello: string, names: string[]) {
      name.write(venue);
      easel.write(hello, names, o.date);
    },
    /** The bars of the browser cover this part of the picture below: its middle moves up. */
    cover(part: number) {
      hidden = part;
    },
    /** The phone tilts or the mouse moves: -1 to 1. */
    tilt(x: number, y: number) {
      lean.x = x;
      lean.y = y;
    },
    /** A finger at x, y (-1 to 1) sends a wave through the silk. */
    stroke(x: number, y: number, power: number) {
      return cloth.group.visible && cloth.stroke(point.set(x, y), camera, air.time.value, power);
    },
    /** Golden dust under the finger. */
    sprinkle: (x: number, y: number, many = 2) => gold.scatter(x, y, aspect, air.time.value, many),
    /** A firework in this place of the screen. */
    launch(x: number, y: number, wide_ = 1, love = false, wait = 0) {
      const depth = 95;
      goal.set((x + 2 * P.side) * wide * depth, (y - 2 * P.shift - hidden) * high * depth, -depth).applyMatrix4(camera.matrixWorld);
      from.set((x * 0.8 + 2 * P.side) * wide * depth, -high * depth * 0.95, -depth).applyMatrix4(camera.matrixWorld);
      right.set(1, 0, 0).transformDirection(camera.matrixWorld);
      show.launch(from, goal, right, 15 * wide_ * Math.min(1.2, wide / 0.27), air.time.value + wait, love);
    },
    /** Night enough for fireworks? */
    dark: () => air.night.value > 0.5,
    thin: world.thin,
    lost: () => renderer.getContext().isContextLost(),
    /** The browser has given the graphics chip back: what was drawn on the chip itself is drawn again. */
    restore: detail.draw,
    /** Milliseconds that this phone really needs for one picture. */
    async cost() {
      const gl = renderer.getContext(),
        dot = new Uint8Array(4),
        times: number[] = [];
      for (const m of [0.6, 3.4, 7.9]) {
        // The first pictures of a scene are always slow, the third one counts.
        for (let k = 0; k < 3; k++) {
          const start = performance.now();
          draw(m, 1 + m);
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot);
          const ms = performance.now() - start;
          // Hopeless: do not hold up the page any longer.
          if (k && ms > 150) return ms;
          if (k === 2) times.push(ms);
          await rest();
        }
      }
      return Math.max(...times);
    },
    info: () => ({ ...renderer.info.render, eye: P.eye.toArray(), at: P.at.toArray(), car: car.group.position.toArray() }),
    leave() {
      forget();
      sky.drop();
      scene.traverse((x) => {
        const mesh = x as T.Mesh;
        mesh.geometry?.dispose();
        (mesh.material as T.Material | undefined)?.dispose?.();
      });
      evening.dispose();
      dark.dispose();
      detail.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
