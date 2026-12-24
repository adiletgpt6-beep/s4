/** Builds the valley from the packed file. Nothing here moves by itself. */
import * as T from "three";
import type { Copies, Pack, Shape } from "./pack";
import { copies, meadow, MOOD, paint, still, trees } from "./light";

export const vec = (a: number[]) => new T.Vector3(a[0], a[1], a[2]);
const bytes = (a: ArrayLike<number>, k: number) => new T.BufferAttribute(a as Uint8Array, k, true);
const own = (a: Float32Array, k: number) => new T.InstancedBufferAttribute(a, k);

/** An order in which any first part of a list is spread evenly over the whole of it. */
function spread(n: number) {
  const step = (a: number, b: number): number => (b ? step(b, a % b) : a);
  let jump = Math.max(1, Math.round(n * 0.618));
  while (step(jump, n) !== 1) jump++;
  return Array.from({ length: n }, (_, i) => (i * jump) % n);
}

/** The same copies with a finer shape for a closer look: it is used up to this distance. */
type Level = { g: T.InstancedBufferGeometry; until: number };
/** Copies that get fewer with the distance: the farther away, the smaller part of them is drawn. */
type Crowd = { levels: Level[]; mesh: T.Mesh; n: number; at: T.Vector3; near: number; far: number };
/** Finer shapes: name, metres on a strong phone, metres on the others. */
const FINER: Record<string, [string, number, number][]> = {
  rose: [
    ["rose_near", 11, 0],
    ["rose_mid", 27, 16],
  ],
  leaf: [["leaf_near", 14, 0]],
};
/** Leaves on a crown: how many per square metre, length, width, how far they stand out. */
const FUR: Record<string, [number, number, number, number]> = {
  cypress: [17, 0.52, 0.17, 0.42],
  olive: [10, 0.4, 0.15, 1.1],
  bush: [90, 0.25, 0.15, 0.9],
  vine: [13, 0.34, 0.2, 0.9],
};
type Tree = { x: number; z: number; wide: number; size: number; forms: [T.InstancedBufferAttribute, number][] };
export type Set3 = { group: T.Group; bloom: T.IUniform<number>; top: T.Vector3 };
export type World = Awaited<ReturnType<typeof build>>;

export async function build(
  { book, read }: Pack,
  strong: boolean,
  ground: T.Texture[],
  /** Lets the page breathe between two pieces of work. */
  rest: () => Promise<unknown>,
) {
  const root = new T.Group(),
    crowds: Crowd[] = [];
  /** Points and triangles of a model; positions stay packed as 0..1 of its box. */
  function shape(s: Shape) {
    const g = new T.BufferGeometry(),
      index = read(s.i) as Uint32Array;
    g.setAttribute("position", new T.BufferAttribute(read(s.p) as Uint16Array, 3, true));
    g.setIndex(new T.BufferAttribute(s.p[2] < 65536 ? new Uint16Array(index) : index, 1));
    return g;
  }
  /** The same with real sizes, for models that are copied. */
  function real(s: Shape) {
    const g = shape(s),
      p = g.getAttribute("position"),
      out = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++)
      for (let c = 0; c < 3; c++) out[i * 3 + c] = p.getComponent(i, c) * s.size[c] + s.lo[c];
    g.setAttribute("position", new T.BufferAttribute(out, 3));
    return g;
  }
  const small = Object.fromEntries(
    Object.entries(book.models).map(([name, m]) => {
      const g = real(m);
      g.setAttribute("a", bytes(read(m.a), 3));
      return [name, g];
    }),
  );
  function crowd(model: string, c: Copies, size: number[], look: Record<string, T.IUniform>) {
    const order = spread(c.n),
      close = Math.max(size[0], size[2]) < 9 ? (FINER[model] ?? []) : [],
      levels = [...close.map(([name, far, less]) => [name, strong ? far : less] as const), [model, Infinity] as const]
        .filter(([, until]) => until)
        .map(([name, until]) => {
          const g = new T.InstancedBufferGeometry();
          g.index = small[name].index;
          g.setAttribute("position", small[name].getAttribute("position"));
          g.setAttribute("a", small[name].getAttribute("a"));
          g.instanceCount = c.n;
          g.boundingSphere = new T.Sphere(vec(size).multiplyScalar(0.5), vec(size).length() / 2 + 0.3);
          return { g, until };
        });
    const put = (name: string, source: ArrayLike<number>, k: number, scale: number) => {
      const out = source instanceof Uint16Array ? new Uint16Array(c.n * k) : new Uint8Array(c.n * k);
      order.forEach((from, to) => {
        for (let i = 0; i < k; i++) out[to * k + i] = source[from * k + i];
      });
      const made =
        scale === 1 ? new T.InstancedBufferAttribute(out, k, true) : own(Float32Array.from(out, (v) => v * scale), k);
      for (const { g } of levels) g.setAttribute(name, made);
    };
    put("at", read(c.p), 3, 1);
    put("turn", read(c.q), 4, 1);
    put("big", read(c.s), 1, c.top / 255);
    put("ia", read(c.a), 3, 1);
    put("ib", read(c.b), 3, 1);
    const mesh = new T.Mesh(levels[0].g, copies({ ...look, size: { value: vec(size) } }, model !== "bud"));
    return { mesh, levels };
  }

  const sets: Record<string, Set3> = {};
  for (const [name, s] of Object.entries(book.sets)) {
    const g = shape(s),
      look = { bloom: { value: 1 }, clear: { value: name === "ridges" ? 0.34 : 1 } };
    g.setAttribute("a", bytes(read(s.a), 3));
    g.setAttribute("b", bytes(read(s.b), 3));
    const group = new T.Group(),
      body = new T.Mesh(g, still(look, T.DoubleSide)),
      spot = s.pivot ? vec(s.pivot) : new T.Vector3();
    body.position.copy(vec(s.lo));
    body.scale.copy(vec(s.size));
    g.boundingSphere = new T.Sphere(new T.Vector3(0.5, 0.5, 0.5), 0.87);
    group.add(body);
    for (const [model, c] of Object.entries(s.copies)) {
      const { mesh, levels } = crowd(model, c, s.size, look);
      mesh.position.copy(vec(s.lo));
      group.add(mesh);
      crowds.push({
        levels,
        mesh,
        n: c.n,
        at: vec(s.size).multiplyScalar(0.5).add(vec(s.lo)).add(spot),
        near: name === "villa" ? 34 : 16,
        far: name === "villa" ? 130 : model === "leaf" ? 60 : 105,
      });
    }
    group.position.copy(spot);
    sets[name] = { group, bloom: look.bloom, top: vec(s.lo).add(vec(s.size)).add(spot) };
    await rest();
  }
  // These travel by themselves and are added where they are needed.
  const loose = ["balloon_a", "balloon_b", "sky_lantern", "doors"];
  for (const [name, { group }] of Object.entries(sets)) if (!loose.includes(name)) root.add(group);

  // The ground: one picture for the evening, one for the night.
  const { edge, spread: bent, ky, kv } = book.uv;
  const floor = shape(book.ground);
  floor.boundingSphere = new T.Sphere(new T.Vector3(0.5, 0.5, 0.5), 0.87);
  floor.setAttribute("d", bytes(read(book.ground.d), 1));
  const land = new T.Mesh(
    floor,
    paint({
      uniforms: { day0: { value: ground[0] }, day1: { value: ground[1] }, grain: { value: ground[2] } },
      vertex: `attribute float d;varying float road;void main(){road=d*8.;place(modelMatrix*vec4(position,1.),vec3(1.),1.);}`,
      extra:
        MOOD +
        `
uniform sampler2D day0,day1,grain;uniform vec3 flash;varying float road;
float bend(float v){
 const vec4 y=vec4(${ky.map((v) => v.toFixed(3)).join()}),k=vec4(${kv.map((v) => v.toFixed(6)).join()});
 return v<y.y?mix(k.x,k.y,(v-y.x)/(y.y-y.x)):v<y.z?mix(k.y,k.z,(v-y.y)/(y.z-y.y)):mix(k.z,k.w,(v-y.z)/(y.w-y.z));
}`,
      pixel: `
 vec2 uv=vec2(.5+.5*asinh(world.x*${(bent / edge).toFixed(6)})/${Math.asinh(bent).toFixed(6)},1.-bend(-world.z));
 c=mood(texture2D(day0,uv).rgb,texture2D(day1,uv).rgb,world.z);
 // Close by: blades of grass, gravel on the road, paving in front of the house.
 float far=length(world-cameraPosition);
 vec2 q=world.xz/2.7;
 vec3 g=texture2D(grain,vec2(q.x,-q.y)).rgb;
 float wild=texture2D(grain,q*.121).g+.6*texture2D(grain,q*.043+.4).g;
 float path=1.-smoothstep(1.75,2.55,road+(wild-.8)*3.4);
 float yard=smoothstep(158.6,160.,-world.z)*(1.-smoothstep(17.,18.6,abs(world.x)));
 float k=mix(mix(g.r*1.04,g.g,path),g.b,yard);
 c*=mix(1.,.36+1.28*k,smoothstep(46.,7.,far)*mix(1.,.8,yard));
 c+=flash*c*exp(-far*.004)*1.5;`,
    }),
  );
  land.position.copy(vec(book.ground.lo));
  land.scale.copy(vec(book.ground.size));
  root.add(land);
  await rest();

  /** Leaves that stand out of a crown: a triangle each, lit like the nearest point of the crown. */
  function fur(t: Shape & Pick<(typeof book.trees)[string], "w">, kind: string) {
    const [many, long, thick, out] = FUR[kind],
      body = real(t),
      p = body.getAttribute("position"),
      index = body.index!.array,
      sway = read(t.w),
      place: number[] = [],
      id: number[] = [],
      tone: number[] = [],
      move: number[] = [],
      [a, b, c, n, at, dir, side] = Array.from({ length: 7 }, () => new T.Vector3());
    let debt = 0,
      seed = 7;
    const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < index.length; i += 3) {
      const own = [index[i], index[i + 1], index[i + 2]];
      if (own.some((v) => !sway[v])) continue; // the trunk
      a.fromBufferAttribute(p, own[0]);
      b.fromBufferAttribute(p, own[1]);
      c.fromBufferAttribute(p, own[2]);
      n.crossVectors(b.clone().sub(a), c.clone().sub(a));
      debt += (n.length() / 2) * many;
      n.normalize();
      for (; debt > 0; debt--) {
        let u = chance(),
          v = chance();
        if (u + v > 1) (u = 1 - u), (v = 1 - v);
        at.copy(a).multiplyScalar(1 - u - v).addScaledVector(b, u).addScaledVector(c, v);
        const grow = 0.65 + 0.7 * chance(),
          shade = 0.16 * (chance() - 0.5);
        dir.set(chance() - 0.5, kind === "cypress" ? 1.15 : 0.35, chance() - 0.5).addScaledVector(n, out).normalize();
        side.set(chance() - 0.5, chance() - 0.5, chance() - 0.5).cross(dir).normalize();
        at.addScaledVector(n, -0.05).addScaledVector(dir, -0.08);
        const near = u > v ? (u > 0.5 ? own[1] : own[0]) : v > 0.5 ? own[2] : own[0];
        for (const [s, k, light] of [
          [-0.5, 0, -0.2],
          [0.5, 0, -0.2],
          [0, 1, 0.34],
        ]) {
          place.push(
            at.x + side.x * thick * grow * s + dir.x * long * grow * k,
            at.y + side.y * thick * grow * s + dir.y * long * grow * k,
            at.z + side.z * thick * grow * s + dir.z * long * grow * k,
          );
          id.push(near);
          tone.push(light + shade);
          move.push(sway[near]);
        }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(place, 3));
    g.setAttribute("id", new T.Float32BufferAttribute(id, 1));
    g.setAttribute("tone", new T.Float32BufferAttribute(tone, 1));
    g.setAttribute("sway", bytes(Uint8Array.from(move), 1));
    return g;
  }

  /** A plant close by: its smooth body with leaves on it. */
  function leafy(m: (typeof book.plants)[string], kind: string) {
    const hair = fur(m, kind),
      n = m.p[2],
      at = hair.getAttribute("position"),
      id = hair.getAttribute("id"),
      tone = hair.getAttribute("tone"),
      body = read(m.p),
      place = new Float32Array((n + at.count) * 3),
      g = new T.BufferGeometry();
    for (let i = 0; i < n * 3; i++) place[i] = body[i] / 65535;
    for (let i = 0; i < at.count; i++)
      for (let c = 0; c < 3; c++) place[(n + i) * 3 + c] = (at.getComponent(i, c) - m.lo[c]) / m.size[c];
    g.setAttribute("position", new T.BufferAttribute(place, 3));
    for (const k of ["a", "b"] as const) {
      const from = read(m[k]),
        out = new Uint8Array((n + at.count) * 3);
      out.set(from);
      for (let i = 0; i < at.count; i++)
        for (let c = 0; c < 3; c++) out[(n + i) * 3 + c] = Math.min(255, from[id.getX(i) * 3 + c] * (1.08 + tone.getX(i)));
      g.setAttribute(k, bytes(out, 3));
    }
    const sway = new Uint8Array(n + at.count);
    sway.set(read(m.w));
    for (let i = 0; i < at.count; i++) sway[n + i] = sway[id.getX(i)];
    g.setAttribute("sway", bytes(sway, 1));
    g.setIndex([...read(m.i), ...Array.from({ length: at.count }, (_, i) => n + i)]);
    return g;
  }

  // Trees keep the colours of all their points in one picture.
  const forest: Tree[] = [],
    leaves: { mesh: T.Mesh; z: number }[] = [],
    GROVE = 42;
  for (const [name, t] of Object.entries(book.trees)) {
    const g = new T.InstancedBufferGeometry(),
      base = shape(t),
      wide = t.p[2],
      rows = t.at.length,
      a = read(t.a),
      b = read(t.b),
      dyes = new Uint8Array(wide * rows * 2 * 4);
    for (let i = 0; i < wide * rows; i++)
      for (let c = 0; c < 3; c++) {
        dyes[i * 4 + c] = a[i * 3 + c];
        dyes[(i + wide * rows) * 4 + c] = b[i * 3 + c];
      }
    const picture = new T.DataTexture(dyes, wide, rows * 2);
    picture.needsUpdate = true;
    g.index = base.index;
    g.setAttribute("position", base.getAttribute("position"));
    g.setAttribute("sway", bytes(read(t.w), 1));
    g.setAttribute("id", new T.BufferAttribute(Float32Array.from({ length: wide }, (_, i) => i), 1));
    const put = (k: number, pick: (v: number[], i: number) => number[]) => own(new Float32Array(t.at.flatMap(pick)), k);
    g.setAttribute("at", put(3, (v) => v.slice(0, 3)));
    const kind = name.slice(0, -1),
      form = put(2, (v) => v.slice(3, 5)),
      mine: Tree[] = t.at.map((v, i) => ({
        x: v[0],
        z: v[2],
        size: v[4],
        wide: v[4] * { cypress: 0.95, olive: 1.7, bush: 0.8 }[kind]!,
        forms: [[form, i]],
      }));
    forest.push(...mine);
    g.setAttribute("form", form);
    g.setAttribute("row", put(1, (_, i) => [i]));
    g.instanceCount = rows;
    const mesh = new T.Mesh(
      g,
      trees({ dyes: { value: picture }, lo: { value: vec(t.lo) }, size: { value: vec(t.size) }, rows: { value: rows } }),
    );
    mesh.frustumCulled = false;
    root.add(mesh);
    if (!strong) continue;
    // Leaves are drawn only on the trees that stand near the guest.
    const crown = fur(t, kind),
      look = trees({ dyes: { value: picture }, lo: { value: new T.Vector3() }, size: { value: new T.Vector3(1, 1, 1) }, rows: { value: rows } });
    look.side = T.DoubleSide;
    const groves = new Map<number, number[]>();
    t.at.forEach((v, i) => {
      const key = Math.floor(v[2] / GROVE);
      groves.set(key, [...(groves.get(key) ?? []), i]);
    });
    for (const [key, list] of groves) {
      const near = new T.InstancedBufferGeometry();
      for (const a of ["position", "id", "tone", "sway"]) near.setAttribute(a, crown.getAttribute(a));
      const some = (k: number, pick: (i: number) => number[]) => own(new Float32Array(list.flatMap(pick)), k),
        form = some(2, (i) => t.at[i].slice(3, 5));
      near.setAttribute("at", some(3, (i) => t.at[i].slice(0, 3)));
      near.setAttribute("form", form);
      near.setAttribute("row", some(1, (i) => [i]));
      near.instanceCount = list.length;
      list.forEach((i, j) => mine[i].forms.push([form, j]));
      const mesh = new T.Mesh(near, look);
      mesh.frustumCulled = false;
      root.add(mesh);
      leaves.push({ mesh, z: (key + 0.5) * GROVE });
    }
    await rest();
  }
  await rest();

  // Small plants stand in bands, so only those in front of the guest are drawn.
  const bands: (Crowd & { z: number; deep: number })[] = [];
  for (const [name, m] of Object.entries(book.plants)) {
    const dress = (s: NonNullable<typeof m.far>) => {
      const g = shape(s);
      g.setAttribute("a", bytes(read(s.a), 3));
      g.setAttribute("b", bytes(read(s.b), 3));
      g.setAttribute("sway", bytes(read(s.w), 1));
      return g;
    };
    const kind = name.slice(0, -1),
      rows = kind === "vine" && strong,
      base = rows ? leafy(m, kind) : dress(m),
      plain = m.far ? dress(m.far) : rows ? dress(m) : undefined,
      at = read(m.at),
      sa = read(m.sa),
      sb = read(m.sb),
      n = m.at[2],
      deep = kind === "vine" ? 40 : 12,
      skin = (s: Shape) =>
        meadow(
          {
            lo: { value: vec(s.lo) },
            size: { value: vec(s.size) },
            from: { value: vec(m.from) },
            span: { value: vec(m.span) },
            kind: { value: new T.Vector2(m.from[4], m.span[4]) },
          },
          kind !== "vine" || strong,
        ),
      look = skin(m),
      lookFar = m.far ? skin(m.far) : look;
    const parts = new Map<number, number[]>();
    for (const i of spread(n)) {
      const key = Math.floor(((at[i * 5 + 2] / 65535) * m.span[2] + m.from[2]) / deep);
      if (!parts.has(key)) parts.set(key, []);
      parts.get(key)!.push(i);
    }
    for (const [key, list] of parts) {
      const shapes = [base, ...(plain ? [plain] : [])].map((from) => {
        const g = new T.InstancedBufferGeometry();
        g.index = from.index;
        for (const a of ["position", "a", "b", "sway"]) g.setAttribute(a, from.getAttribute(a));
        g.instanceCount = list.length;
        return g;
      });
      const take = (source: ArrayLike<number>, wide: number, from: number, k: number, max: number) => {
        const out = new Float32Array(list.length * k);
        list.forEach((i, j) => {
          for (let c = 0; c < k; c++) out[j * k + c] = source[i * wide + from + c] / max;
        });
        return own(out, k);
      };
      const given = {
        at: take(at, 5, 0, 3, 65535),
        form: take(at, 5, 3, 2, 65535),
        ia: take(sa, 3, 0, 3, 255),
        ib: take(sb, 3, 0, 3, 255),
      };
      const [near, far] = { vine: [90, 190], lavender: [40, 96], poppy: [30, 76], daisy: [24, 56], tuft: [24, 46] }[kind]!;
      // The farther shape has its own size, so it is a mesh of its own.
      shapes.forEach((g, i) => {
        for (const [name, a] of Object.entries(given)) g.setAttribute(name, a);
        const mesh = new T.Mesh(g, i ? lookFar : look);
        mesh.frustumCulled = false;
        root.add(mesh);
        const edge = rows ? 44 : strong ? 13 : 5;
        bands.push({
          levels: [{ g, until: plain && !i ? edge : Infinity }],
          mesh,
          n: list.length,
          at: new T.Vector3(i ? edge : 0, 0, 0),
          z: (key + 0.5) * deep,
          deep,
          near,
          far,
        });
      });
    }
    await rest();
  }

  // Height of the ground, so that the camera never dives into a hill.
  const { x, y, lo, size, z } = book.height,
    heights = read(z);
  function height(px: number, pz: number) {
    const u = Math.min(x[2] - 1.001, Math.max(0, (px - x[0]) / x[1])),
      v = Math.min(y[2] - 1.001, Math.max(0, (-pz - y[0]) / y[1])),
      i = u | 0,
      j = v | 0,
      at = (a: number, b: number) => heights[a * y[2] + b],
      s = u - i,
      t = v - j;
    return (
      lo +
      (size / 65535) *
        ((at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t)
    );
  }

  let share = strong ? 1 : 0.6;
  /** How much of a crowd is worth drawing at this distance. */
  const part = (d: number, { n, near, far }: Crowd) => {
    const reach = near + (far - near) * (0.5 + 0.5 * share),
      k = d <= near ? 1 : d >= reach ? 0 : 0.2 + 0.8 * (1 - (d - near) / (reach - near)) ** 1.6;
    return Math.round(n * k * (0.35 + 0.65 * share));
  };
  return {
    root,
    sets,
    land,
    /** Trees that would stand between the camera and what it shows are taken away. */
    clear(blocks: (x: number, z: number, wide: number) => boolean) {
      for (const { x, z, wide, size, forms } of forest) {
        const s = blocks(x, z, wide) ? 0 : size;
        for (const [form, i] of forms)
          if (form.getY(i) !== s) {
            form.setY(i, s);
            form.needsUpdate = true;
          }
      }
    },
    height,
    shape,
    small,
    /** Fewer copies on a phone that gets tired. */
    thin(k: number) {
      share = Math.min(share, k);
    },
    /** Decides what is drawn from this place. `looks` is the direction of the camera. */
    cull(eye: T.Vector3, looks: T.Vector3) {
      for (const c of crowds) {
        const d = c.at.distanceTo(eye),
          k = part(d, c),
          { g } = c.levels.find((l) => d < l.until)!;
        c.mesh.visible = k > 0;
        c.mesh.geometry = g;
        g.instanceCount = k;
      }
      for (const { mesh, z } of leaves)
        mesh.visible = Math.abs(z - eye.z) < GROVE / 2 + 38 * share && (z - eye.z) * Math.sign(looks.z || -1) > -GROVE / 2 - 3;
      for (const b of bands) {
        const d = Math.max(0, Math.abs(b.z - eye.z) - b.deep / 2),
          behind = (b.z - eye.z) * Math.sign(looks.z || -1) < -b.deep / 2 - 4 && Math.abs(looks.z) > 0.55,
          // A bush has two shapes: `at.x` is where the simple one begins, `until` where the fine one ends.
          k = behind || d < b.at.x || d >= b.levels[0].until ? 0 : part(d, b);
        b.mesh.visible = k > 0;
        b.levels[0].g.instanceCount = k;
      }
    },
  };
}
