/**
 * The timetable of the flight through the valley, counted in screens of scrolling.
 * The valley (voyage.ts), the words over it (Voyage.tsx) and the film (director.ts) all follow it.
 */
export const PLAN = {
  /** The camera stands in front of the wreath, then flies through it. */
  ring: [0.2, 0.98],
  date: [1.62, 2.62],
  /** The five points of the programme. */
  stops: [0, 1, 2, 3, 4].map((k) => [3.2 + k * 0.76, 3.57 + k * 0.76]),
  gate: 6.86,
  house: [7.55, 8.15],
  silk: [8.62, 9.35],
  /** The scenes stay on the screen until here, then the form comes up. */
  end: 9.62,
};
/** The height of the whole track in screens. */
export const TRACK = PLAN.end + 1;

export const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** 0 before a, 1 after b, soft at both ends. */
export const span = (v: number, a: number, b: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** 1 between a and b, with soft edges of the given width outside. */
export const within = (v: number, a: number, b: number, edge = 0.12) => span(v, a - edge, a) * (1 - span(v, b, b + edge));
