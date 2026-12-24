/**
 * Decides what the guest's phone and network get. Both are judged by themselves and separately: a
 * strong phone on a slow network gets every effect with a small film, a weak phone on fast Wi-Fi
 * gets light scenes. The judging itself starts with the first line of the page, see early.ts.
 *
 * 1 weak, 2 medium, 3 strong. For checks only: ?phone=1&net=3, or ?quality=light|medium|high for both.
 */
import type { Level } from "./early";
export type { Level };

const lower = (a: Level, b: Level) => Math.min(a, b) as Level;
let strength: Level | undefined;

/** How much drawing the phone can take. */
export const phone = (): Level => (strength ??= window.s4!.phone());

/** Sharpest canvas worth drawing on this phone. */
export const sharpness = () => Math.min(devicePixelRatio || 1, [1, 1.5, 2][phone() - 1]);

const WEAKER = "s4-weaker";
/** Calls back when the phone turned out to be weaker than it seemed. */
export function onWeaker(change: () => void) {
  addEventListener(WEAKER, change);
  return () => removeEventListener(WEAKER, change);
}

/**
 * Watches the frames while the guest scrolls or the opening plays. If they keep coming late,
 * pictures get coarser and sparks fewer. Scenes never disappear while they are being watched.
 */
export function watchFrames() {
  if (window.s4!.asked("phone")) return () => {};
  let raf = 0,
    last = 0,
    until = 0,
    late = 0,
    times: number[] = [];
  const frame = (now: number) => {
    raf = 0;
    const gap = now - last;
    last = now;
    if (gap < 1000) times.push(gap);
    if (times.length >= 30) {
      // A phone saving its battery draws a steady 30 frames, that is fine.
      const middle = times.sort((a, b) => a - b)[15];
      times = [];
      late = middle > 38 ? late + 1 : 0;
      if (late >= 2 && strength! > 1) {
        late = 0;
        strength = (strength! - 1) as Level;
        dispatchEvent(new Event(WEAKER));
      }
    }
    if (now < until && !document.hidden && strength! > 1) raf = requestAnimationFrame(frame);
  };
  const wake = () => {
    until = performance.now() + 700;
    if (raf || phone() === 1) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  addEventListener("scroll", wake, { passive: true });
  addEventListener("s4-film", wake);
  return () => {
    cancelAnimationFrame(raf);
    removeEventListener("scroll", wake);
    removeEventListener("s4-film", wake);
  };
}

/**
 * The network level for things that are fetched now. It is measured by every file that has arrived
 * so far, so a wrong first guess corrects itself on the way.
 */
export function net(): Level {
  const { asked, speed } = window.s4!,
    link = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection,
    given = asked("net");
  if (given) return given;
  if (link?.saveData || /2g/.test(link?.effectiveType ?? "")) return 1;
  const level = (mbit: number) => (mbit < 1.8 ? 1 : mbit < 7 ? 2 : 3),
    real = speed();
  try {
    if (!real) {
      // Everything has come from the phone's own store: what was it like the last time?
      const known = Number(localStorage.getItem("s4-speed"));
      return known ? level(known) : link?.effectiveType === "3g" ? 1 : 2;
    }
    localStorage.setItem("s4-speed", real.toFixed(1));
  } catch {}
  return real ? level(real) : 2;
}

/** Small pictures for weak phones and slow networks. */
export const lean = () => net() === 1 || phone() === 1;
/** The film must suit both the network and the phone. */
export const filmLevel = () => lower(net(), phone());
