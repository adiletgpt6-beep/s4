/** Builds the valley from the packed file. Nothing here moves by itself. */
import * as T from "three";
import type { Copies, Pack, Shape } from "./pack";
import { copies, meadow, paint, still, trees } from "./light";

const vec = (a: number[]) => new T.Vector3(a[0], a[1], a[2]);
const bytes = (a: ArrayLike<number>, k: number) => new T.BufferAttribute(a as Uint8Array, k, true);
const each = (a: ArrayLike<number>, k: number) => new T.InstancedBufferAttribute(a as Uint8Array, k, true);

export type Set3 = { group: T.Group; lit: T.IUniform<number>; clear: T.IUniform<number> };
export type World = ReturnType<typeof build>;

export function build({ book, read }: Pack, strong: boolean, ground: T.Texture[]) {
  const root = new T.Group();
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
  function crowd(model: string, c: Copies, size: number[], own: Record<string, T.IUniform>) {
    const g = new T.InstancedBufferGeometry(),
      base = small[model];
    g.index = base.index;
    g.setAttribute("position", base.getAttribute("position"));
    g.setAttribute("a", base.getAttribute("a"));
    g.setAttribute("at", each(read(c.p), 3));
    g.setAttribute("turn", each(read(c.q), 4));
    const big = read(c.s),
      sizes = new Float32Array(c.n);
    for (let i = 0; i < c.n; i++) sizes[i] = (big[i] / 255) * c.top;
    g.setAttribute("big", new T.InstancedBufferAttribute(sizes, 1));
    g.setAttribute("ia", each(read(c.a), 3));
    g.setAttribute("ib", each(read(c.b), 3));
    g.instanceCount = c.n;
    const mesh = new T.Mesh(g, copies({ ...own, size: { value: vec(size) } }, model === "leaf"));
    g.boundingSphere = new T.Sphere(vec(size).multiplyScalar(0.5), vec(size).length() / 2 + 0.3);
    return mesh;
  }

  const sets: Record<string, Set3> = {};
  for (const [name, s] of Object.entries(book.sets)) {
    const g = shape(s),
      own = { lit: { value: 0 }, clear: { value: name === "ridges" ? 0.62 : 1 } };
    g.setAttribute("a", bytes(read(s.a), 3));
    g.setAttribute("b", bytes(read(s.b), 3));
    const inner = new T.Group(),
      group = new T.Group(),
      body = new T.Mesh(g, still(own, T.DoubleSide));
    body.position.copy(vec(s.lo));
    body.scale.copy(vec(s.size));
    g.boundingSphere = new T.Sphere(new T.Vector3(0.5, 0.5, 0.5), 0.87);
    inner.add(body);
    for (const [model, c] of Object.entries(s.copies)) {
      const mesh = crowd(model, c, s.size, own);
      mesh.position.copy(vec(s.lo));
      inner.add(mesh);
    }
    group.add(inner);
    if (s.pivot) group.position.copy(vec(s.pivot));
    sets[name] = { group, lit: own.lit, clear: own.clear };
  }
  // These travel by themselves and are added where they are needed.
  const loose = ["balloon_a", "balloon_b", "sky_lantern", "doors"];
  for (const [name, { group }] of Object.entries(sets)) if (!loose.includes(name)) root.add(group);

  // The ground: one picture for the evening, one for the night.
  const { edge, spread, ky, kv } = book.uv;
  const floor = shape(book.ground);
  floor.boundingSphere = new T.Sphere(new T.Vector3(0.5, 0.5, 0.5), 0.87);
  const land = new T.Mesh(
    floor,
    paint({
      uniforms: { day0: { value: ground[0] }, day1: { value: ground[1] } },
      vertex: `void main(){place(modelMatrix*vec4(position,1.),vec3(1.),1.);}`,
      extra: `
uniform sampler2D day0,day1;uniform float night,dusk,time;uniform vec3 flash;
float bend(float v){
 const vec4 y=vec4(${ky.map((v) => v.toFixed(3)).join()}),k=vec4(${kv.map((v) => v.toFixed(6)).join()});
 return v<y.y?mix(k.x,k.y,(v-y.x)/(y.y-y.x)):v<y.z?mix(k.y,k.z,(v-y.y)/(y.z-y.y)):mix(k.z,k.w,(v-y.z)/(y.w-y.z));
}`,
      pixel: `
 vec2 uv=vec2(.5+.5*asinh(world.x*${(spread / edge).toFixed(6)})/${Math.asinh(spread).toFixed(6)},bend(-world.z));
 vec3 a=texture2D(day0,uv).rgb,b=texture2D(day1,uv).rgb;
 float d=dusk*(1.-night*.6);
 c=mix(a,b,smoothstep(0.,1.,night));
 c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(1.08,.84,.98),.28*d)*mix(vec3(1.),vec3(1.05,.83,.9),d);
 c+=flash*c*exp(-length(world-cameraPosition)*.004)*1.5;`,
    }),
  );
  land.position.copy(vec(book.ground.lo));
  land.scale.copy(vec(book.ground.size));
  root.add(land);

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
    const put = (k: number, pick: (v: number[], i: number) => number[]) =>
      new T.InstancedBufferAttribute(new Float32Array(t.at.flatMap(pick)), k);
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

  // Small plants stand in bands, so only those in front of the guest are drawn.
  const bands: { mesh: T.Mesh; z: number; reach: number }[] = [];
  for (const [name, m] of Object.entries(book.plants)) {
    const base = shape(m),
      at = read(m.at),
      sa = read(m.sa),
      sb = read(m.sb),
      kind = name.slice(0, -1),
      n = m.at[2],
      reach = { vine: 170, lavender: 95, poppy: 75, tuft: 46 }[kind]!,
      deep = kind === "vine" ? 40 : 14,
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
    for (let i = 0; i < n; i++) {
      if (!strong && kind !== "vine" && i % 5 > 2) continue;
      const z = (at[i * 5 + 2] / 65535) * m.span[2] + m.from[2],
        key = Math.floor(z / deep);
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
        return new T.InstancedBufferAttribute(out, k);
      };
      g.setAttribute("at", take(at, 5, 0, 3, 65535));
      g.setAttribute("form", take(at, 5, 3, 2, 65535));
      g.setAttribute("ia", take(sa, 3, 0, 3, 255));
      g.setAttribute("ib", take(sb, 3, 0, 3, 255));
      g.instanceCount = list.length;
      const mesh = new T.Mesh(g, look);
      mesh.frustumCulled = false;
      root.add(mesh);
      bands.push({ mesh, z: (key + 0.5) * deep, reach: strong ? reach : reach * 0.62 });
    }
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
  return { root, sets, land, bands, height, shape, small };
}
