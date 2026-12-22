// Soft page movements. They always give way to the guest's own finger.
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const jump = (top: number) => window.scrollTo({ top, behavior: "instant" });
let stop = () => {};

function run(frame: (elapsed: number) => boolean) {
  stop();
  let raf = 0;
  const began = performance.now(),
    gestures = ["wheel", "touchmove", "keydown"];
  const end = () => {
    cancelAnimationFrame(raf);
    gestures.forEach((name) => window.removeEventListener(name, end));
  };
  const step = (now: number) => {
    if (frame(Math.max(0, now - began))) raf = requestAnimationFrame(step);
    else end();
  };
  gestures.forEach((name) => window.addEventListener(name, end, { passive: true }));
  raf = requestAnimationFrame(step);
  stop = end;
}

/** End any movement that is still going on. */
export const rest = () => stop();

/** Scroll to a place that may still move while we are on the way. */
export function ease(place: () => number, ms: number) {
  if (calm()) return jump(place());
  const from = scrollY;
  run((elapsed) => {
    const t = Math.min(1, elapsed / ms),
      k = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
    jump(from + (place() - from) * k);
    return t < 1;
  });
}

/** Travel far: the page dissolves into the evening and opens again near the place. */
export function glide(place: () => number, veil: HTMLElement) {
  const way = place() - scrollY;
  if (calm() || Math.abs(way) < innerHeight * 1.6) return ease(place, 1000);
  stop();
  veil.classList.add("shut");
  setTimeout(() => {
    jump(place() - Math.sign(way) * innerHeight * 0.45);
    // Two frames let the scenes take their places behind the veil.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        veil.classList.remove("shut");
        ease(place, 1300);
      }),
    );
  }, 430);
}

/** Keep an element under the finger while the page around it changes size. */
export function hold(el: HTMLElement, ms = 600) {
  const at = el.getBoundingClientRect().top;
  run((elapsed) => {
    // The form may have been sent and replaced meanwhile.
    if (!el.isConnected) return false;
    const slip = el.getBoundingClientRect().top - at;
    if (Math.abs(slip) > 1) jump(scrollY + slip);
    return elapsed < ms;
  });
}
