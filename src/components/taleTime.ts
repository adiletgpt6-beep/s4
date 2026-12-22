// One clock for the love story: words, sparks and film all follow it.
// 0 title, 1 the boy, 2 the girl, 3 the book, 4 the lake, 5 the heart, 6 the end.
export const SPAN = 6;
export const clamp = (v: number) => Math.max(0, Math.min(1, v));
export const ramp = (v: number, a: number, b: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const line = (v: number, points: [number, number][]) => {
  if (v <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i],
      [px, py] = points[i - 1];
    if (v <= x) return py + ((y - py) * (v - px)) / (x - px);
  }
  return points[points.length - 1][1];
};
/** Position in the story from the track's box on the screen. */
export const storyTime = (top: number, height: number, screen: number) =>
  (SPAN * -top) / Math.max(1, height - screen);
/** Where the film stands, 0 to 1. */
export const filmAt = (u: number) =>
  line(u, [
    [0.7, 0],
    [1.85, 0.2],
    [2.2, 0.34],
    [2.85, 0.53],
    [2.95, 0.585],
    [4.85, 0.585],
    [5.4, 0.69],
    [6, 0.73],
  ]);
/** How visible the film is: it gives way to the sparks for the title, the book and the lake. */
export const filmLight = (u: number) =>
  Math.max(
    1 - ramp(u, -1.05, -0.6),
    ramp(u, 0.6, 0.98) * (1 - ramp(u, 2.72, 2.98)),
    ramp(u, 4.92, 5.22),
  );
/** A slow push of the camera. */
export const filmZoom = (u: number) =>
  line(u, [
    [-0.6, 1],
    [-0.59, 1.16],
    [1.3, 1.2],
    [1.75, 1.02],
    [2.2, 1.02],
    [2.9, 1.16],
    [2.99, 1.16],
    [3, 1],
    [6, 1.03],
  ]);
