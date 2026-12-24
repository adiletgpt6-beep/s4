import { sharpness } from "../lib/device";

export const clamp = (v: number) => Math.max(0, Math.min(1, v));
export const span = (v: number, a: number, b: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  fade: number;
  hue: string;
  phase: number;
};
const rooms = new WeakMap<Element, { w: number; h: number }>();
let watcher: ResizeObserver | undefined;
/** How large an element is, without making the browser lay the page out for every picture. */
export function room(el: HTMLElement) {
  let size = rooms.get(el);
  if (!size) {
    rooms.set(el, (size = { w: el.clientWidth, h: el.clientHeight }));
    watcher ??= new ResizeObserver((list) => {
      for (const { target } of list) Object.assign(rooms.get(target)!, { w: target.clientWidth, h: target.clientHeight });
    });
    watcher.observe(el);
  }
  return size;
}
export function fit(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  const d = sharpness(),
    { w, h } = room(canvas);
  if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) {
    canvas.width = Math.round(w * d);
    canvas.height = Math.round(h * d);
  }
  ctx.setTransform(d, 0, 0, d, 0, 0);
  return [w, h];
}
const glints = new Map<string, HTMLCanvasElement>();
// Pre-drawn glowing dot: far cheaper than a canvas shadow for every spark.
export function glint(color: string) {
  let c = glints.get(color);
  if (!c) {
    c = document.createElement("canvas");
    c.width = c.height = 32;
    const x = c.getContext("2d")!,
      g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, "#fffdf0");
    g.addColorStop(0.18, color);
    g.addColorStop(1, color + "00");
    x.fillStyle = g;
    x.fillRect(0, 0, 32, 32);
    glints.set(color, c);
  }
  return c;
}

// Centre of the wax seal, as in the CSS of the seal button.
export const sealY = (w: number, h: number) => h / 2 + Math.max(w * 0.135, h * 0.076);
