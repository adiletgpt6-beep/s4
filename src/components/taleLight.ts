import { phone, sharpness } from "../lib/device";
import { clamp, filmZoom, ramp } from "./taleTime";
import { ROSE } from "./rose";

// Thousands of sparks draw the story: a rose, an old book in the rain,
// sunrise over Issyk-Kul that turns into a ring, and a heart.
// x and y are in half-widths of the sheet around the middle of the drawing.
const TAU = Math.PI * 2,
  EYE = 3.4;
const out = { x: 0, y: 0, z: 0, r: 0, g: 0, b: 0, a: 0, s: 1 };
type Spark = typeof out;
type Seed = [number, number, number, number];
type Shape = (p: Spark, i: number, seed: Seed, u: number, time: number) => void;

const gold = (p: Spark, a: number, warmth = 0) => {
  p.r = 1;
  p.g = 0.78 - warmth * 0.2;
  p.b = 0.42 - warmth * 0.2;
  p.a = a;
};
const twinkle = (time: number, seed: Seed) =>
  0.72 + 0.28 * Math.sin(time * (1.5 + seed[2] * 3) + seed[3] * TAU);

/** Loose dust that fills the air around every drawing. */
const dust: Shape = (p, _, seed, u, time) => {
  p.x = (seed[0] - 0.5) * 2.5 + Math.sin(time * 0.2 + seed[2] * TAU) * 0.06;
  p.y = ((((seed[1] + time * 0.012 * (0.4 + seed[2])) % 1) + 1) % 1 - 0.62) * 3.4;
  p.z = (seed[3] - 0.5) * 1.6;
  gold(p, 0.5 * seed[2] * twinkle(time, seed));
  p.s = 0.7 + seed[3] * 1.3;
};

function roseShape(): Shape {
  const raw = atob(ROSE),
    n = raw.length / 2;
  return (p, i, seed, u, time) => {
    if (i % 9 === 0) return dust(p, i, seed, u, time);
    const stem = i % 13 === 0,
      k = (i % n) * 2;
    let x = (raw.charCodeAt(k) / 255) * 220,
      y = (raw.charCodeAt(k + 1) / 255) * 340;
    if (stem) {
      // The hand hid the end of the stem in the film.
      const t = seed[0];
      x = 80 - t * 8 + (seed[1] < 0.5 ? -4 : 4) * (1 - t * 0.5);
      y = 285 + t * 34;
    }
    const red = !stem && y < 158 && !(y > 129 && x < 88);
    // A gentle bow of the whole flower, deeper in the middle of the bud.
    const cx = (x - 102) / 146,
      cy = (158 - y) / 146,
      z = red ? 0.42 - cx * cx * 0.7 : 0,
      sway = Math.sin(time * 0.5) * 0.3 + (0.3 - u) * 0.5;
    p.x = cx * Math.cos(sway) + z * Math.sin(sway) + (seed[2] - 0.5) * 0.012;
    p.y = cy + (seed[3] - 0.5) * 0.012;
    p.z = z * Math.cos(sway) - cx * Math.sin(sway);
    const a = (red ? 0.62 : 0.4) * twinkle(time, seed);
    if (red) {
      p.r = 1;
      p.g = 0.36 + seed[2] * 0.18;
      p.b = 0.32;
    } else {
      p.r = 0.86;
      p.g = 0.86;
      p.b = 0.46;
    }
    p.a = a;
    p.s = 0.78;
  };
}

/** During the film most sparks rest inside the glowing rose the boy is holding. */
const held: Shape = (p, i, seed, u, time) => {
  if (i % 14 === 0) return dust(p, i, seed, u, time);
  const zoom = filmZoom(u),
    late = ramp(u, 1.9, 2.5);
  p.x = (0.24 - 0.14 * late) * zoom + (seed[0] - 0.5) * 0.16;
  p.y = (0.02 - 0.2 * late) * zoom + (seed[1] - 0.5) * 0.16;
  p.z = 0;
  p.r = 1;
  p.g = 0.4;
  p.b = 0.34;
  p.a = 0;
  p.s = 1;
};

/** The old book: pages turn through sixteen years, rain begins, the petal slips out. */
const book: Shape = (p, i, seed, u, time) => {
  const kind = i % 20,
    turn = ramp(u, 2.95, 3.5),
    rain = ramp(u, 3.3, 3.5);
  let a = 0,
    b = 0,
    h = 0,
    light = 0.5;
  if (kind >= 16) {
    // Rain: short bright strokes made of neighbouring sparks.
    const drop = Math.floor(i / 20),
      f = (Math.sin(drop * 91.7) * 43758.5453) % 1,
      g = (Math.sin(drop * 47.3) * 24634.6345) % 1,
      fall = (((time * (0.75 + 0.35 * Math.abs(f)) + Math.abs(g)) % 1) + 1) % 1;
    p.x = f * 1.25 - 0.06 * fall;
    p.y = 1.35 - fall * 3 - (kind - 16) * 0.016;
    p.z = g * 0.9;
    p.r = 0.72;
    p.g = 0.84;
    p.b = 1;
    // The rain fades out above the words.
    p.a = rain * (0.3 + 0.22 * (kind - 16)) * clamp((p.y + 0.86) * 4);
    p.s = 0.8;
    return;
  }
  if (kind === 15) {
    // The dry petal rises out of the open page.
    const t = ramp(u, 3.42, 3.8),
      e = seed[0] * TAU,
      q = (seed[1] < 0.55 ? 1 : seed[1]) * 0.13,
      spin = Math.sin(time * 0.9) * 0.85;
    const px = Math.cos(e) * q * (1 + 0.35 * Math.sin(e)),
      py = Math.sin(e) * q * 1.25;
    p.x = 0.3 - 0.22 * t + px * Math.cos(spin) + Math.sin(time * 1.1) * 0.05 * t;
    p.y = -0.05 + 0.82 * t + py + Math.sin(time * 1.7) * 0.03 * t;
    p.z = 0.35 + px * Math.sin(spin);
    p.r = 1;
    p.g = 0.32;
    p.b = 0.34;
    p.a = 0.5 * ramp(u, 3.36, 3.46);
    p.s = 0.9;
    return;
  }
  const side = seed[3] < 0.5 ? -1 : 1;
  const rise = (s: number) => 0.2 * Math.sin(Math.PI * Math.pow(s, 0.55)) * (1 - 0.25 * s);
  if (kind < 5) {
    // Pages in flight, one after another.
    const page = i % 5,
      go = ramp(turn * 1.9 - page * 0.22, 0, 1),
      angle = Math.PI * go,
      edge = seed[0] < 0.55;
    let s = seed[1];
    b = seed[2];
    if (edge) {
      const e = seed[1] * 3;
      s = e < 1 ? e : e < 2 ? 1 : e - 2;
      b = e < 1 ? 0 : e < 2 ? e - 1 : 1;
    } else {
      s = 0.14 + 0.72 * s;
      b = 0.12 + 0.095 * Math.floor(b * 8);
    }
    const curl = Math.sin(angle) * 0.45 * s * s;
    a = s * Math.cos(angle - curl);
    h = rise(s) * Math.abs(Math.cos(angle)) + s * Math.sin(angle - curl) + 0.012;
    light = edge ? 0.75 : 0.34;
  } else if (kind < 10) {
    // Written lines on the open pages.
    const row = Math.floor(seed[1] * 9),
      word = 0.13 + 0.74 * seed[0],
      gap = Math.sin(word * 34 + row * 2.4 + side) > 0.72;
    a = side * word;
    b = 0.1 + row * 0.098;
    h = rise(word) + 0.004;
    light = gap ? 0 : 0.36;
  } else if (kind < 14) {
    // Edges of the block of pages.
    const e = seed[0] * 3,
      layer = Math.floor(seed[1] * 4),
      s = e < 1 ? e : e < 2 ? 1 : e - 2;
    b = e < 1 ? 0 : e < 2 ? e - 1 : 1;
    a = side * s * (1 + layer * 0.012);
    h = rise(s) - layer * 0.026;
    light = layer ? 0.36 : 0.8;
  } else {
    // Cover and spine.
    const e = seed[0] * 3.4,
      s = e < 1 ? e : e < 2 ? 1 : e < 3 ? e - 2 : 0;
    b = e < 1 ? -0.04 : e < 2 ? (e - 1) * 1.08 - 0.04 : e < 3 ? 1.04 : seed[1];
    a = side * s * 1.07;
    h = e < 3 ? -0.12 : -0.01;
    light = 0.6;
    p.s = 1.2;
  }
  // Look down at the book, turning around it a little.
  const w = 0.78,
    yaw = Math.sin(time * 0.25) * 0.1 + (u - 3.4) * 0.35,
    d = (b - 0.5) * 1.06,
    X = a * w * Math.cos(yaw) + d * Math.sin(yaw),
    D = d * Math.cos(yaw) - a * w * Math.sin(yaw),
    tilt = 0.86;
  p.x = X;
  p.y = -0.12 + D * Math.sin(tilt) * 0.95 + h * Math.cos(tilt) * 1.25;
  p.z = -D * Math.cos(tilt) + h * Math.sin(tilt);
  gold(p, light * twinkle(time, seed), kind >= 14 ? 0.5 : 0);
  p.s = kind >= 14 ? 1.15 : 0.9;
};

const ridge = (x: number, layer: number) => {
  const peak = (at: number, high: number, wide: number) =>
    high * Math.max(0, 1 - Math.abs(x - at) / wide);
  const rough =
    0.022 * Math.sin(x * 23 + layer * 5) + 0.014 * Math.sin(x * 51 + layer * 2) + 0.008 * Math.sin(x * 97);
  return layer
    ? Math.max(peak(-1.02, 0.42, 0.7), peak(-0.45, 0.24, 0.42), peak(0.42, 0.2, 0.4), peak(1.05, 0.46, 0.7)) +
        rough * 0.7
    : Math.max(peak(-0.7, 0.86, 0.72), peak(-0.18, 0.5, 0.46), peak(0.24, 0.42, 0.44), peak(0.76, 0.94, 0.78)) +
        rough;
};
/** Sunrise over the lake. The sun is a wedding ring and its first ray is the stone. */
const lake: Shape = (p, i, seed, u, time) => {
  const kind = i % 20,
    dawn = ramp(u, 3.95, 4.55),
    shore = -0.22;
  p.z = 0;
  p.s = 0.95;
  if (kind < 7) {
    const layer = i % 3 ? 0 : 1,
      x = (seed[0] - 0.5) * 2.5,
      top = ridge(x, layer);
    // Mostly the crest, partly snow running down from it.
    const down = seed[1] < 0.5 ? 0 : seed[2] * top * 0.7,
      vein = Math.round((seed[0] - 0.5) * 34) / 34;
    // Snow runs down in thin slanting veins.
    p.x = down ? vein * 2.5 + down * Math.sin(vein * 90) * 0.7 : x;
    p.y = shore + Math.max(0.01, (down ? ridge(vein * 2.5, layer) : top) - down) - layer * 0.02;
    p.z = layer * 0.35 - 0.3;
    gold(p, (down ? 0.3 * (1 - seed[2]) : layer ? 0.45 : 0.75) * twinkle(time, seed) * (0.55 + 0.45 * dawn), layer * 0.5);
    if (!layer) {
      p.g = 0.82;
      p.b = 0.62;
    }
    return;
  }
  if (kind < 13) {
    // Water: broken horizontal lights, brightest under the sun.
    const depth = seed[1] * seed[1],
      row = Math.floor(depth * 26) / 26,
      near = Math.exp(-(((seed[0] - 0.5) * 2.4) ** 2) * 7);
    const path = seed[2] < 0.5;
    p.x = (seed[0] - 0.5) * (path ? 0.5 + row * 0.6 : 2.5) + Math.sin(time * 1.3 + row * 40) * 0.03;
    p.y = shore - 0.03 - row * 0.62;
    p.z = row * 0.5;
    gold(
      p,
      (path ? 0.75 * dawn : 0.2 + 0.25 * near) *
        (0.45 + 0.55 * Math.sin(time * 2 + row * 60 + seed[0] * 30) ** 2),
      path ? 0.35 : 0,
    );
    if (!path) {
      p.r = 0.75;
      p.b = 0.75;
    }
    return;
  }
  const cy = shore - 0.34 + 1.2 * dawn,
    R = 0.28;
  if (kind < 17) {
    // The band of the ring: two rims and an engraved middle.
    const e = seed[0] * TAU,
      sway = Math.sin(time * 0.6) * 0.35,
      rim = i % 3 === 0 ? 0 : i % 3 === 1 ? 1 : seed[1],
      depth = (rim - 0.5) * 0.16;
    const x = Math.cos(e) * R;
    p.x = x * Math.cos(sway) + depth * Math.sin(sway);
    p.y = cy + Math.sin(e) * R;
    p.z = depth * Math.cos(sway) - x * Math.sin(sway);
    const shine = 0.55 + 0.45 * Math.sin(e * 2 + time * 1.4);
    gold(p, 0.95 * shine, 0.1);
    p.s = 1.15;
  } else if (kind === 17) {
    // The stone, a small faceted crown.
    const points: [number, number][] = [
        [-0.1, 0.05], [-0.06, 0.1], [0.06, 0.1], [0.1, 0.05], [0, -0.07], [-0.1, 0.05],
        [0.1, 0.05], [0.035, 0.05], [0, -0.07], [-0.035, 0.05], [-0.06, 0.1], [0, 0.05], [0.06, 0.1],
      ],
      k = seed[0] * (points.length - 1),
      n = Math.floor(k),
      f = k - n;
    p.x = (points[n][0] + (points[n + 1][0] - points[n][0]) * f) * 1.25;
    p.y = cy + R + 0.08 + (points[n][1] + (points[n + 1][1] - points[n][1]) * f) * 1.25;
    p.z = 0.05;
    p.r = 0.92;
    p.g = 0.96;
    p.b = 1;
    p.a = 0.55 * ramp(dawn, 0.55, 0.9);
    p.s = 0.75;
    return;
  } else {
    // Rays bursting from the stone.
    const ray = Math.floor(seed[0] * 22),
      e = (ray / 22) * TAU + time * 0.05,
      long = ray % 2 ? 0.95 : 0.55,
      q = 0.14 + seed[1] * long;
    p.x = Math.cos(e) * q;
    p.y = cy + R + 0.1 + Math.sin(e) * q;
    p.z = -0.1;
    gold(p, 0.55 * (1 - seed[1]) * ramp(dawn, 0.6, 1) * twinkle(time, seed));
    p.s = 0.8;
    return;
  }
  // What is still behind the mountains or under the water stays unseen.
  if (p.y < shore + Math.max(ridge(p.x, 0), ridge(p.x, 1))) p.a *= 0.05;
  if (p.y < shore) p.a = 0;
};

/** The heart gathers exactly where the film then lights its own. */
const heart: Shape = (p, i, seed, u, time) => {
  if (i % 8 === 0) return dust(p, i, seed, u, time);
  const e = seed[0] * TAU,
    s = Math.sin(e),
    beat = 1 + 0.02 * Math.sin(time * 3),
    loose = (seed[1] - 0.5) * (seed[2] < 0.3 ? 0.22 : 0.05);
  p.x = (1 + loose) * 0.9 * s * s * s * beat;
  p.y =
    0.02 + ((1 + loose) * 0.86 * beat * (13 * Math.cos(e) - 5 * Math.cos(2 * e) - 2 * Math.cos(3 * e) - Math.cos(4 * e))) / 16;
  p.z = loose;
  gold(p, 0.6 * twinkle(time, seed), 0.7 + seed[3] * 0.7);
  p.b += 0.16;
  p.s = 0.95;
};
/** After the heart the sparks drift apart. */
const farewell: Shape = (p, i, seed, u, time) => {
  dust(p, i, seed, u, time);
  if (i % 9) p.a = 0;
};

// Every spark is on its way from one place to the next one; `way` tells how far it has come.
const vertex = `attribute vec3 at,to;attribute vec4 tint,tone;attribute float size,grow;uniform vec3 view;uniform float way;varying vec4 c;
void main(){vec3 p=mix(at,to,way);float k=${EYE.toFixed(1)}/max(.4,${EYE.toFixed(1)}-p.z);gl_Position=vec4(p.x*k*view.x,p.y*k*view.y+view.z,0.,1.);
gl_PointSize=mix(size,grow,way)*k;c=mix(tint,tone,way);}`;
const fragment = `precision mediump float;varying vec4 c;
void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);float core=exp(-d*14.),glow=exp(-d*3.2)*.2*(1.-d);
if(d>1.)discard;float a=c.a*(core+max(0.,glow));gl_FragColor=vec4(mix(c.rgb,vec3(1.),core*.45)*a,a*.6);}`;

export type Light = { draw: (u: number, time: number) => void; resize: () => void; close: () => void };

/**
 * `parts`: for every picture only one part of the sparks gets new places from the processor, and
 * the graphics chip carries them there until it is their turn again.
 */
export function taleLight(canvas: HTMLCanvasElement, count: number, parts: number): Light | null {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  // Two places for each spark, eight numbers each.
  const PLACE = 8,
    STRIDE = PLACE * 2,
    data = new Float32Array(count * STRIDE);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
  for (const [name, size, offset] of [
    ["at", 3, 0],
    ["tint", 4, 3],
    ["size", 1, 7],
    ["to", 3, PLACE],
    ["tone", 4, PLACE + 3],
    ["grow", 1, PLACE + 7],
  ] as const) {
    const place = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(place);
    gl.vertexAttribPointer(place, size, gl.FLOAT, false, STRIDE * 4, offset * 4);
  }
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const view = gl.getUniformLocation(program, "view"),
    way = gl.getUniformLocation(program, "way"),
    /** Sparks number j, j + parts, j + 2 * parts... lie next to each other. */
    amount = (j: number, all: number) => Math.ceil((all - j) / parts),
    starts = Array.from({ length: parts }, (_, j) =>
      Array.from({ length: j }, (_, k) => amount(k, count)).reduce((a, b) => a + b, 0),
    );
  const seeds = Array.from(
    { length: count },
    () => [Math.random(), Math.random(), Math.random(), Math.random()] as Seed,
  );
  // Each drawing holds until the next one starts to form.
  const plan: [Shape, number, number][] = [
    [dust, -9, -9],
    [roseShape(), -0.6, -0.05],
    [held, 0.55, 1.05],
    [book, 2.62, 3.02],
    [lake, 3.72, 4.1],
    [heart, 4.74, 5.12],
    [farewell, 5.2, 5.5],
  ];
  const one = { ...out },
    two = { ...out };
  let grain = 6,
    alive = count,
    beat = -1,
    cost = 0;
  function resize() {
    // Soft sparks forgive a small canvas, and a weak phone gains the most from it.
    const ratio = sharpness() * (phone() === 1 ? 0.62 : 1),
      w = canvas.clientWidth,
      h = canvas.clientHeight;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    gl!.viewport(0, 0, canvas.width, canvas.height);
    // Drawings never outgrow a short screen; their middle sits above the words.
    const fit = Math.min(1, (h * 0.69) / w / 1.42);
    grain = Math.max(9, (w / 390) * 10.5 * Math.sqrt(9000 / count)) * ratio * (0.6 + 0.4 * fit);
    gl!.uniform3f(view, fit, (fit * w) / h, 0.2);
  }
  /** New places for one part of the sparks. */
  function renew(part: number, u: number, time: number, first: boolean) {
    let n = plan.length - 1;
    while (n > 1 && u < plan[n][1]) n--;
    const k = clamp((u - plan[n][1]) / (plan[n][2] - plan[n][1])),
      [next] = plan[n],
      [last] = plan[n - 1],
      begin = starts[part] * STRIDE;
    let o = begin;
    for (let i = part; i < alive; i += parts, o += STRIDE) {
      const seed = seeds[i];
      two.s = 1;
      next(two, i, seed, u, time);
      let { x, y, z, r, g, b, a, s } = two;
      if (k < 1) {
        const m = ramp(k * 1.55 - seed[3] * 0.55, 0, 1);
        one.s = 1;
        last(one, i, seed, u, time);
        // Sparks swirl on their way from one drawing to the next.
        const fly = Math.sin(Math.PI * m),
          e = seed[0] * TAU + m * 4,
          far = fly * (0.12 + 0.42 * seed[2]);
        x = one.x + (x - one.x) * m + Math.cos(e) * far;
        y = one.y + (y - one.y) * m + Math.sin(e) * far;
        z = one.z + (z - one.z) * m + fly * seed[1] * 0.9;
        r = one.r + (r - one.r) * m;
        g = one.g + (g - one.g) * m;
        b = one.b + (b - one.b) * m;
        a = one.a + (a - one.a) * m + fly * 0.12;
        s = one.s + (s - one.s) * m;
      }
      const to = o + PLACE;
      if (!first) for (let c = 0; c < PLACE; c++) data[o + c] = data[to + c];
      data[to] = x;
      data[to + 1] = y;
      data[to + 2] = z;
      data[to + 3] = r;
      data[to + 4] = g;
      data[to + 5] = b;
      data[to + 6] = a;
      data[to + 7] = s * grain;
      if (first) for (let c = 0; c < PLACE; c++) data[o + c] = data[to + c];
    }
    gl!.bufferSubData(gl!.ARRAY_BUFFER, begin * 4, data.subarray(begin, o));
  }
  function draw(u: number, time: number) {
    const started = performance.now(),
      first = ++beat === 0;
    gl!.clearColor(0, 0, 0, 0);
    gl!.clear(gl!.COLOR_BUFFER_BIT);
    for (let part = 0; part < parts; part++) {
      const turn = (beat + part) % parts;
      if (first || !turn) renew(part, u, time, first);
      gl!.uniform1f(way, (turn + 1) / parts);
      gl!.drawArrays(gl!.POINTS, starts[part], amount(part, alive));
    }
    // A slow phone gets fewer sparks instead of a jerky picture.
    cost += (performance.now() - started - cost) * 0.1;
    if (cost > 5 && alive > 2000) {
      alive = Math.max(2000, Math.round(alive * 0.8));
      cost = 2.5;
    }
  }
  resize();
  return {
    draw,
    resize,
    close: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}
