/**
 * The journey through the valley. Its clock is the page itself: `m` counts the screens the guest
 * has scrolled since the valley appeared, so everything here plays forwards and backwards.
 */
import * as T from "three";
import { line } from "../lib/line";
import { dome } from "./dome";
import { air } from "./light";
import { unpack } from "./pack";
import { ride, road } from "./ride";
import { dust, fireflies, fireworks, forget, halos, petals } from "./sparks";
import { balloons, date, lanterns, sign, silks } from "./wonders";
import { build, vec } from "./world";

const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** 0 before a, 1 after b, soft at both ends. */
export const span = (v: number, a: number, b: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const soft = (v: number, a: number, b: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * t * (t * (t * 6 - 15) + 10);
};
/** Between a and b, with soft edges of the given width. */
export const within = (v: number, a: number, b: number, edge = 0.12) =>
  span(v, a - edge, a) * (1 - span(v, b, b + edge));

/** The scenes in screens of scrolling. The page (Voyage.tsx) and the film (director.ts) use them too. */
export const PLAN = {
  ring: [0.2, 0.98],
  date: [1.62, 2.62],
  stops: [0, 1, 2, 3, 4].map((k) => [3.2 + k * 0.76, 3.57 + k * 0.76]),
  gate: 6.86,
  house: [7.55, 8.15],
  silk: [8.62, 9.35],
  /** The scenes stay on the screen until here, then the form comes up. */
  end: 9.62,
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

type Pose = { eye: T.Vector3; at: T.Vector3; shift: number };
const pose = (): Pose => ({ eye: new T.Vector3(), at: new T.Vector3(), shift: 0 });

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
  // The page moves on between two pieces of work: a frame first, then the next piece.
  let began = performance.now();
  const rest = async () => {
    alive();
    if (performance.now() - began < 7) return;
    await new Promise((next) => (document.hidden ? setTimeout(next, 30) : requestAnimationFrame(() => setTimeout(next, 0))));
    began = performance.now();
    alive();
  };
  const picture = (name: string) =>
    new Promise<T.Texture>((done, fail) => {
      const img = new Image();
      img.onload = () =>
        (img.decode?.() ?? Promise.resolve())
          .catch(() => {})
          .then(() => {
            const t = new T.Texture(img);
            t.anisotropy = 4;
            t.needsUpdate = true;
            done(t);
          });
      img.onerror = () => fail(new Error(name));
      img.src = `/valley/${name}.webp`;
    });
  const [pack, evening, dark] = await Promise.all([
    unpack("/valley/world.bin", o.signal),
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
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(61, 0.46, 0.3, 2600),
    world = await build(pack, o.strong, [evening, dark], rest),
    track = road(book.road),
    sky = dome(o.strong);
  scene.matrixAutoUpdate = false;
  scene.add(sky.mesh, world.root);

  const car = ride(pack, world),
    lamps = halos(book.glows),
    flies = fireflies(o.strong ? 90 : 50),
    rain = petals(o.strong ? 130 : 70),
    trail = dust(46),
    fleet = balloons(world),
    lights = lanterns(pack, world, o.strong ? 90 : 48),
    figures = date(book),
    cloth = silks(o.colors),
    show = fireworks(o.strong ? 230 : 130);
  await rest();
  scene.add(car.group, lamps.points, flies.points, rain.mesh, trail.points, fleet.group, lights.group, figures.group, cloth.group, show.group);
  car.write(o.date);
  figures.write(o.date);

  // The date hangs over the straight part of the road.
  const DATE = 51,
    spot = new T.Vector3();
  track.at(DATE, spot);
  figures.group.position.set(spot.x, spot.y + 4.15, spot.z);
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
  welcome.position.set(house.x, house.y + 1.7, house.z - 0.6);
  scene.add(welcome);

  // ---- The camera -------------------------------------------------------------------------------
  const ring = vec(book.places.wreath.at),
    views = book.views.map(vec),
    stages = ["welcome", "ceremony", "dinner", "concert", "cake"].map((k) => vec(book.places[k].at)),
    marks = views.map((v) => track.near(v.x, v.z));
  let aspect = 0.46,
    wide = 0.27,
    high = 0.589;
  /** How far to stand so that something of w × h metres takes this part of the screen. */
  const away = (w: number, h: number, part = 0.9, tall = 0.6) => Math.max(w / 2 / part / wide, h / 2 / tall / high);
  const parked = marks.map((s) => s + 9.5),
    home = track.length - 7.5;
  /** Where on the road the car is. */
  const drive = line(
    [-1, 0.3, 0.98, D0, D1, ...STOPS.flat(), PLAN.gate, H0, 12],
    [5, 8, 33, 43, 48.5, ...parked.flatMap((s, k) => [s, s + (k === 4 ? 1.5 : 2.5)]), track.length - 19, home, home + 0.01],
  );
  const v = new T.Vector3(),
    w = new T.Vector3();
  const chase = (p: Pose, m: number) => {
    const s = drive(m);
    track.at(s - 9.2, p.eye);
    p.eye.y += 3.5;
    track.at(s + 8.5, p.at);
    p.at.y += 1.5;
    p.shift = 0;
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
        p.shift = 0;
      },
    ],
    [
      R0,
      R1,
      (p, m) => {
        const k = span(m, R0 - 0.2, R1);
        p.eye.set(0.5 * Math.sin((k - 0.4) * 2.4), ring.y + 0.42 - 0.3 * k, ring.z + away(4.2, 4.3, 0.96, 0.6) + 0.8 - 1.3 * k);
        p.at.set(0, ring.y + 0.04, ring.z);
        p.shift = 0.02;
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
        p.shift = 0.115;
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
      },
    ],
    [
      H0 - 0.05,
      H1,
      (p, m) => {
        const k = span(m, H0 - 0.3, H1);
        p.eye.set(-1.6 + 1.9 * k, house.y + 3.5 - 0.7 * k, house.z + 27 - 6.5 * k);
        p.at.set(house.x, house.y + 3.5 - 0.4 * k, house.z);
        p.shift = 0.02 + 0.17 * span(m, H0, H0 + 0.25);
      },
    ],
    [
      S0,
      S1,
      (p, m) => {
        const k = clamp((m - S0 + 0.2) / (S1 - S0 + 0.4));
        p.eye.set(bar[0] + 1.6 - 3.2 * k, bar[1] + 2.05, bar[2] + away(6.6, 4.6, 0.95, 0.5) - 0.7 * k);
        p.at.set(bar[0], bar[1] + 2.35, bar[2]);
        p.shift = 0.02;
      },
    ],
    [
      S1 + 0.55,
      99,
      (p, m) => {
        // Up over the roof, to the moon and the lanterns.
        const k = span(m, S1, S1 + 1.6);
        p.eye.set(bar[0] + 9 + 3 * k, house.y + 7.5 + 5 * k, house.z + 41 - 7 * k);
        p.at.copy(p.eye).add(v.set(0.17, 0.27 + 0.06 * k, -1));
        p.shift = 0;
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
      mixed(A, P, near * (start === D1 ? 0.5 : 0.82), P);
    } else mixed(A, B, start === R1 ? k * k * (3 - 2 * k) : soft(k, 0, 1), P);
  }

  // ---- One picture ------------------------------------------------------------------------------
  let W = 0,
    H = 0,
    dots = 0,
    lean = { x: 0, y: 0 },
    last = 0,
    puffed = 0;
  const looks = new T.Vector3(),
    unit = new T.Vector3(),
    screenshot = { x: 0, y: 0, size: 0 };
  const units = [lamps.uniforms, flies.uniforms, trail.uniforms, lights.uniforms];
  function size(width: number, height: number, density: number) {
    W = width;
    H = height;
    dots = density;
    renderer.setPixelRatio(density);
    renderer.setSize(width, height, false);
    aspect = width / height;
    // A phone held upright sees a tall picture, a wide window gets a calmer lens.
    camera.fov = 61 - 24 * clamp((aspect - 0.62) / 0.7);
    camera.aspect = aspect;
    high = Math.tan((camera.fov * Math.PI) / 360);
    wide = high * aspect;
    sky.size(Math.round(width * density), Math.round(height * density));
    const scale = (height * density) / 2 / high / 1.0;
    for (const u of units) u.scale.value = scale;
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
    air.front.value = 44 - 330 * clamp((m + 0.62) / 0.95) ** 1.7;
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
    looks.copy(unit);
    v.crossVectors(unit, w.set(0, 1, 0)).normalize();
    P.eye.addScaledVector(v, lean.x * Math.min(1.6, far * 0.06) + 0.03 * Math.sin(time * 0.6));
    P.eye.y += lean.y * Math.min(0.8, far * 0.03) + 0.03 * Math.sin(time * 0.83 + 1);
    P.eye.y = Math.max(P.eye.y, world.height(P.eye.x, P.eye.z) + 1.1);
    camera.position.copy(P.eye);
    camera.lookAt(P.at);
    camera.setViewOffset(W, H, 0, P.shift * H, W, H);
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
    if (figures.group.visible) {
      figures.group.scale.setScalar(Math.min(1.35, (away(1, 1, 1, 1) ? 1 : 1) * Math.min(1.35, wide / 0.27)));
      figures.fall(clamp((m - D0 + 0.12) / 0.42));
    }

    fleet.group.visible = m > -0.5;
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
      leaf.rotation.y = (i ? -1 : 1) * open * 1.5;
      leaf.visible = m > LAST;
    });
    welcome.visible = open > 0.001;
    welcome.power(open, time);
    cloth.group.visible = m > H1 - 0.1 && m < S1 + 0.7;
    cloth.open(clamp((m - S0 + 0.2) / 0.42));

    const busy = show.play(air.time.value, (H * dots) / 2 / high);
    world.cull(P.eye, looks);
    world.sets.lamps.group.position.y = -4.5 * (1 - span(m, -0.35, 0.15));
    world.sets.farms.group.position.y = -9 * (1 - span(m, -0.3, 0.2));
    const flat = m < 0.3 ? Math.max(0.001, span(m, -0.32, 0.12)) : 1;
    for (const k of ["villa", "gate", "silk", "welcome", "ceremony", "dinner", "concert", "cake"]) world.sets[k].group.scale.y = flat;

    renderer.clear();
    sky.paint(renderer, camera);
    renderer.render(scene, camera);
    // The place of the wreath on the screen, for the words inside it.
    v.set(ring.x, wreath.group.position.y, ring.z).project(camera);
    screenshot.x = (v.x * 0.5 + 0.5) * W;
    screenshot.y = (0.5 - v.y * 0.5) * H;
    screenshot.size = H / 2 / high / Math.max(0.2, camera.position.z - ring.z);
    return { hour, busy, dt, ring: screenshot, passed: camera.position.z < ring.z + 0.5 };
  }

  // ---- Everything is sent to the graphics chip piece by piece, before the guest arrives ----------
  size(390, 844, 1);
  draw(0.5, 0);
  await rest();
  await renderer.compileAsync(scene, camera).catch(() => {});
  alive();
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
    write(venue: string) {
      name.write(venue);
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
    /** A firework in this place of the screen. */
    launch(x: number, y: number, wide_ = 1, love = false, wait = 0) {
      const depth = 95;
      goal.set(x * wide * depth, (y + 2 * P.shift) * high * depth, -depth).applyMatrix4(camera.matrixWorld);
      from.set(x * wide * depth * 0.8, -high * depth * 0.95, -depth).applyMatrix4(camera.matrixWorld);
      right.set(1, 0, 0).transformDirection(camera.matrixWorld);
      show.launch(from, goal, right, 15 * wide_ * Math.min(1.2, wide / 0.27), air.time.value + wait, love);
    },
    /** Night enough for fireworks? */
    dark: () => air.night.value > 0.5,
    thin: world.thin,
    lost: () => renderer.getContext().isContextLost(),
    info: () => ({ ...renderer.info.render, eye: P.eye.toArray(), at: P.at.toArray() }),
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
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
