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

/** Copies that get fewer with the distance: the farther away, the smaller part of them is drawn. */
type Crowd = { g: T.InstancedBufferGeometry; mesh: T.Mesh; n: number; at: T.Vector3; near: number; far: number };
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
    const g = new T.InstancedBufferGeometry(),
      base = small[model],
      order = spread(c.n);
    g.index = base.index;
    g.setAttribute("position", base.getAttribute("position"));
    g.setAttribute("a", base.getAttribute("a"));
    const put = (name: string, source: ArrayLike<number>, k: number, scale: number) => {
      const out = source instanceof Uint16Array ? new Uint16Array(c.n * k) : new Uint8Array(c.n * k);
      order.forEach((from, to) => {
        for (let i = 0; i < k; i++) out[to * k + i] = source[from * k + i];
      });
      if (scale === 1) return g.setAttribute(name, new T.InstancedBufferAttribute(out, k, true));
      return g.setAttribute(name, own(Float32Array.from(out, (v) => v * scale), k));
    };
    put("at", read(c.p), 3, 1);
    put("turn", read(c.q), 4, 1);
    put("big", read(c.s), 1, c.top / 255);
    put("ia", read(c.a), 3, 1);
    put("ib", read(c.b), 3, 1);
    g.instanceCount = c.n;
    const mesh = new T.Mesh(g, copies({ ...look, size: { value: vec(size) } }, model === "leaf"));
    g.boundingSphere = new T.Sphere(vec(size).multiplyScalar(0.5), vec(size).length() / 2 + 0.3);
    return mesh;
  }

  const sets: Record<string, Set3> = {};
  for (const [name, s] of Object.entries(book.sets)) {
    const g = shape(s),
      look = { bloom: { value: 1 }, clear: { value: name === "ridges" ? 0.62 : 1 } };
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
      const mesh = crowd(model, c, s.size, look);
      mesh.position.copy(vec(s.lo));
      group.add(mesh);
      crowds.push({
        g: mesh.geometry as T.InstancedBufferGeometry,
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
  const land = new T.Mesh(
    floor,
    paint({
      uniforms: { day0: { value: ground[0] }, day1: { value: ground[1] } },
      vertex: `void main(){place(modelMatrix*vec4(position,1.),vec3(1.),1.);}`,
      extra:
        MOOD +
        `
uniform sampler2D day0,day1;uniform vec3 flash;
float bend(float v){
 const vec4 y=vec4(${ky.map((v) => v.toFixed(3)).join()}),k=vec4(${kv.map((v) => v.toFixed(6)).join()});
 return v<y.y?mix(k.x,k.y,(v-y.x)/(y.y-y.x)):v<y.z?mix(k.y,k.z,(v-y.y)/(y.z-y.y)):mix(k.z,k.w,(v-y.z)/(y.w-y.z));
}`,
      pixel: `
 vec2 uv=vec2(.5+.5*asinh(world.x*${(bent / edge).toFixed(6)})/${Math.asinh(bent).toFixed(6)},bend(-world.z));
 c=mood(texture2D(day0,uv).rgb,texture2D(day1,uv).rgb,world.z);
 c+=flash*c*exp(-length(world-cameraPosition)*.004)*1.5;`,
    }),
  );
  land.position.copy(vec(book.ground.lo));
  land.scale.copy(vec(book.ground.size));
  root.add(land);
  await rest();

  // Trees keep the colours of all their points in one picture.
  for (const t of Object.values(book.trees)) {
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
    g.setAttribute("form", put(2, (v) => v.slice(3, 5)));
    g.setAttribute("row", put(1, (_, i) => [i]));
    g.instanceCount = rows;
    const mesh = new T.Mesh(
      g,
      trees({ dyes: { value: picture }, lo: { value: vec(t.lo) }, size: { value: vec(t.size) }, rows: { value: rows } }),
    );
    mesh.frustumCulled = false;
    root.add(mesh);
  }
  await rest();

  // Small plants stand in bands, so only those in front of the guest are drawn.
  const bands: (Crowd & { z: number; deep: number })[] = [];
  for (const [name, m] of Object.entries(book.plants)) {
    const base = shape(m),
      at = read(m.at),
      sa = read(m.sa),
      sb = read(m.sb),
      kind = name.slice(0, -1),
      n = m.at[2],
      deep = kind === "vine" ? 40 : 12,
      look = meadow(
        {
          lo: { value: vec(m.lo) },
          size: { value: vec(m.size) },
          from: { value: vec(m.from) },
          span: { value: vec(m.span) },
          kind: { value: new T.Vector2(m.from[4], m.span[4]) },
        },
        kind === "tuft" || kind === "poppy",
      );
    base.setAttribute("a", bytes(read(m.a), 3));
    base.setAttribute("b", bytes(read(m.b), 3));
    base.setAttribute("sway", bytes(read(m.w), 1));
    const parts = new Map<number, number[]>();
    for (const i of spread(n)) {
      const key = Math.floor(((at[i * 5 + 2] / 65535) * m.span[2] + m.from[2]) / deep);
      if (!parts.has(key)) parts.set(key, []);
      parts.get(key)!.push(i);
    }
    for (const [key, list] of parts) {
      const g = new T.InstancedBufferGeometry();
      g.index = base.index;
      for (const a of ["position", "a", "b", "sway"]) g.setAttribute(a, base.getAttribute(a));
      const take = (source: ArrayLike<number>, wide: number, from: number, k: number, max: number) => {
        const out = new Float32Array(list.length * k);
        list.forEach((i, j) => {
          for (let c = 0; c < k; c++) out[j * k + c] = source[i * wide + from + c] / max;
        });
        return own(out, k);
      };
      g.setAttribute("at", take(at, 5, 0, 3, 65535));
      g.setAttribute("form", take(at, 5, 3, 2, 65535));
      g.setAttribute("ia", take(sa, 3, 0, 3, 255));
      g.setAttribute("ib", take(sb, 3, 0, 3, 255));
      g.instanceCount = list.length;
      const mesh = new T.Mesh(g, look);
      mesh.frustumCulled = false;
      root.add(mesh);
      const [near, far] = { vine: [90, 190], lavender: [26, 84], poppy: [34, 80], tuft: [26, 50] }[kind]!;
      bands.push({ g, mesh, n: list.length, at: new T.Vector3(), z: (key + 0.5) * deep, deep, near, far });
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
        const k = part(c.at.distanceTo(eye), c);
        c.mesh.visible = k > 0;
        c.g.instanceCount = k;
      }
      for (const b of bands) {
        const d = Math.max(0, Math.abs(b.z - eye.z) - b.deep / 2),
          behind = (b.z - eye.z) * Math.sign(looks.z || -1) < -b.deep / 2 - 4 && Math.abs(looks.z) > 0.55,
          k = behind ? 0 : part(d, b);
        b.mesh.visible = k > 0;
        b.g.instanceCount = k;
      }
    },
  };
}
