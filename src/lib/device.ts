/**
 * Finds out by itself what the guest's phone and network can take. The two are judged
 * separately: a strong phone on a slow network gets every effect with a small film, a weak
 * phone on fast Wi-Fi gets light scenes.
 *
 * 1 weak, 2 medium, 3 strong. For checks only: ?phone=1&net=3, or ?quality=light|medium|high for both.
 */
export type Level = 1 | 2 | 3;

type Hints = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean; effectiveType?: string; downlink?: number };
};
const lower = (a: Level, b: Level) => Math.min(a, b) as Level;

function wanted(name: "phone" | "net"): Level | undefined {
  const query = new URLSearchParams(location.search),
    level = Number(query.get(name)) || ["light", "medium", "high"].indexOf(query.get("quality") ?? "") + 1;
  return level >= 1 && level <= 3 ? (level as Level) : undefined;
}

/** What the phone says about itself. */
function described(): Level {
  const { deviceMemory: memory, hardwareConcurrency: cores } = navigator as Hints;
  // iPhones hide their memory and report fewer cores than they have: only the test below judges them.
  if (!memory && /iPhone|iPad|Macintosh/.test(navigator.userAgent)) return 3;
  if ((memory ?? 6) <= 2 || cores <= 2) return 1;
  return (memory ?? 6) <= 4 || cores <= 4 ? 2 : 3;
}

/** A small sum: about 2-3 ms on a strong phone, 12 and more on a weak one. */
function sum() {
  const start = performance.now(),
    cells = new Float32Array(2048);
  let x = 0.5;
  for (let i = 0; i < 60_000; i++) {
    x = Math.sin(x * 1.7 + i) * 0.5 + 0.5;
    cells[i & 2047] += x * cells[(i * 7) & 2047] * 0.5 + x;
  }
  return cells[5] < 0 ? 0 : performance.now() - start;
}

let strength: Level | undefined,
  fixed = false;

/** How much drawing the phone can take. */
export function phone(): Level {
  if (strength) return strength;
  const asked = wanted("phone");
  if (asked) {
    fixed = true;
    return (strength = asked);
  }
  strength = described();
  // The best of a few runs: the page is busy loading, one run alone would be unfair.
  let best = Infinity;
  for (let i = 0; i < 4 && best > 5; i++) best = Math.min(best, sum());
  if (best > 11) strength = 1;
  else if (best > 6) strength = lower(strength, 2);
  return strength;
}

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
  if (fixed) return () => {};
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

/** Speed in Mbit/s at which the first files of the page really arrived. */
function measured() {
  const spans: [number, number][] = [];
  let bytes = 0;
  for (const file of performance.getEntriesByType("resource") as PerformanceResourceTiming[]) {
    // Files from the browser's own store say nothing about the network.
    if (!file.transferSize || !file.encodedBodySize || !file.responseStart) continue;
    if (/\.(mp4|m4a)/.test(file.name)) continue;
    bytes += file.encodedBodySize;
    spans.push([file.responseStart, file.responseEnd]);
  }
  if (bytes < 60_000) return;
  let busy = 0,
    end = 0;
  for (const [from, to] of spans.sort((a, b) => a[0] - b[0])) {
    busy += Math.max(0, to - Math.max(from, end));
    end = Math.max(end, to);
  }
  return (bytes * 8) / 1000 / Math.max(1, busy);
}

let speed: Level | undefined;
/** What is known about the network so far; undefined while nothing has been measured. */
function judge(): Level | undefined {
  const asked = wanted("net");
  if (asked) return asked;
  const link = (navigator as Hints).connection;
  if (link?.saveData || /2g/.test(link?.effectiveType ?? "")) return 1;
  const real = measured();
  if (real) return real < 1.8 ? 1 : real < 7 ? 2 : 3;
}
/** The network level for things that are fetched now. */
export function net(): Level {
  return (speed ??= judge()) ?? ((navigator as Hints).connection?.effectiveType === "3g" ? 1 : 2);
}
/** Waits until the first pictures have shown how fast the network is, but not for long. */
export async function measureNet() {
  const start = performance.now();
  // Three seconds without 60 KB: the network is slow, whatever it calls itself.
  while (!(speed ??= judge()) && performance.now() - start < 3000)
    await new Promise((next) => setTimeout(next, 120));
  const cached = !performance
    .getEntriesByType("resource")
    .some((file) => (file as PerformanceResourceTiming).transferSize);
  return (speed ??= cached ? net() : 1);
}

/** Small pictures for weak phones and slow networks. */
export const lean = () => net() === 1 || phone() === 1;
/** The film must suit both the network and the phone. */
export const filmLevel = () => lower(net(), phone());

/**
 * Runs before the first picture is asked for: when the browser already knows that the
 * phone or the network is weak, even the cover comes in its small version.
 */
export const EARLY = `(function(n,q){var c=n.connection||{},p=q.get("phone"),w=q.get("net"),l=q.get("quality");
if(p||w||l?p==1||w==1||l=="light":c.saveData||/2g|3g/.test(c.effectiveType)||n.deviceMemory<=2)
document.documentElement.dataset.cover="lean"})(navigator,new URLSearchParams(location.search))`;
