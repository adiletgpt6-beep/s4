/**
 * One beat for all scenes. For every picture first everybody looks where things are, then
 * everybody moves: in this order the browser lays the page out once and not once for every scene.
 */
/** Looks at the page and returns what it wants to change there. */
export type Step = (now: number) => void | (() => void);

let waiting = new Set<Step>(),
  leading = new Set<Step>(),
  raf = 0;
const followers = new Set<Step>();
let shape: ResizeObserver | undefined;

/** One scene in trouble must not stop the others. */
function safely<T>(run: () => T) {
  try {
    return run();
  } catch (error) {
    setTimeout(() => {
      throw error;
    });
  }
}
function beat(now: number) {
  raf = 0;
  if (leading.size) {
    const first = leading;
    leading = new Set();
    for (const step of first) safely(() => step(now));
    moved();
  }
  const steps = waiting;
  waiting = new Set();
  const moves = [...steps].map((step) => safely(() => step(now)));
  for (const move of moves) if (move) safely(move);
}
/** Takes part in the next picture. */
export function next(step: Step) {
  waiting.add(step);
  raf ||= requestAnimationFrame(beat);
}
/** Scrolls the page in the next picture: it goes first, and all scenes follow in the same picture. */
export function lead(step: Step) {
  leading.add(step);
  raf ||= requestAnimationFrame(beat);
}
export function drop(step: Step) {
  waiting.delete(step);
  leading.delete(step);
}

const moved = () => followers.forEach(next);
/** Takes part whenever the page has moved or changed its shape. Returns how to stop it. */
export function follow(step: Step) {
  if (!followers.size) {
    addEventListener("scroll", moved, { passive: true });
    addEventListener("resize", moved);
    shape = new ResizeObserver(moved);
    shape.observe(document.body);
  }
  followers.add(step);
  next(step);
  return () => {
    followers.delete(step);
    drop(step);
    if (followers.size) return;
    removeEventListener("scroll", moved);
    removeEventListener("resize", moved);
    shape?.disconnect();
  };
}

/** Long work in pieces: after a few milliseconds the page gets its picture first, then comes the next piece. */
export function pieces(signal: AbortSignal) {
  const alive = () => {
    if (signal.aborted) throw new DOMException("", "AbortError");
  };
  let began = performance.now();
  return async () => {
    alive();
    if (performance.now() - began < 7) return;
    await new Promise((go) => (document.hidden ? setTimeout(go, 30) : requestAnimationFrame(() => setTimeout(go, 0))));
    began = performance.now();
    alive();
  };
}
