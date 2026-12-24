/**
 * "Watch as a film": the invitation turns its own pages, from the names to the last embrace.
 *
 * The director only moves the scroll, so every scene plays exactly as it does under a finger.
 * The route is one smooth line through the key moments, and its clock is the song: the rings
 * meet and the pictures change on a strong beat. Any touch stops the film; it goes on from the
 * place where the guest has left the page.
 */
import { BAR, song, UPBEAT } from "./Music";
import { line } from "../lib/line";
import { PLAN, TRACK } from "../valley/plan";
import { rest } from "./glide";
import { tall } from "./screen";
import { SPAN } from "./taleTime";

/** The bar on which the lids open: until then the names are written in the dark. */
export const OPENING = 2;
/** Letters per second that everybody reads without haste. */
const READING = 20;

type Frame = {
  el: HTMLElement;
  top: number;
  height: number;
  screen: number;
  /** Height of the black bars above and below the picture. */
  bars: number[];
};
/** The page position for a moment `v` of the scene, counted by the scene's own clock. */
type Clock = (v: number, f: Frame) => number;
/** Screens past the top of the scene. */
const screens: Clock = (v, { top, screen }) => top + v * screen;
/** A card between the two black bars: 0 shows its first line, 1 its last one. */
const card: Clock = (v, { top, height, screen, bars: [above, below] }) => {
  const room = screen - above - below,
    spare = room - height;
  return top - above - (spare > 16 ? spare / 2 - v * 0.02 * screen : 8 + v * (spare - 16));
};
const SCENES: Record<string, [selector: string, clock: Clock]> = {
  hero: [".hero", screens],
  // The same clocks as in atelier.ts, taleTime.ts and Journey.
  rings: [
    ".jewel",
    (v, { top, height, screen }) => top - 0.6 * screen + v * (height - 0.4 * screen),
  ],
  tale: [".tale", (v, { top, height, screen }) => top + (v * (height - screen)) / SPAN],
  letter: [".story article", card],
  left: [".countdown", screens],
  date: [".calendar", screens],
  plan: [".unroll", screens],
  road: [
    ".trip",
    (v, { el, top, height }) => {
      const map = el.querySelector<HTMLElement>(".road")!.offsetHeight;
      return top - (innerHeight - map) / 2 + v * (height - map);
    },
  ],
  place: [".venue article", card],
  dress: [".dress", screens],
  // The flight through the valley (Voyage.tsx) takes the place of the last five where the phone can fly.
  valley: [".voyage", (v, { top, height }) => top + (v * height) / TRACK],
  answer: ["#rsvp", card],
  finale: ["footer", screens],
};

type Stop = {
  scene: keyof typeof SCENES;
  /** The moment on the scene's own clock at which the camera arrives. */
  at: number;
  /** Bars on the way there; `read` adds nothing but patience: at least the time this text needs. */
  bars: number;
  read?: string;
  /** Arrive exactly on a strong beat. */
  beat?: true;
};
const to = (scene: string, at: number, bars: number, more?: Partial<Stop>): Stop => ({
  scene,
  at,
  bars,
  ...more,
});
const chapter = (n: number) => `.page:nth-child(${n}) :is(h3, p)`;

/** The director's cut. Change the pace here: the fewer bars, the faster the camera. */
const ROUTE: Stop[] = [
  // The names over the hills. The sun goes down, fireworks rise.
  to("hero", 0, 0),
  to("hero", 0.05, 1.75),
  to("hero", 0.72, 1.75),
  to("hero", 0.95, 1.5),
  // Two rings meet, the stone shines up close, sparks close into a heart.
  to("rings", 0.2, 1.25),
  to("rings", 0.385, 1.5, { beat: true }),
  to("rings", 0.6, 1.5),
  to("rings", 0.71, 1.5),
  to("rings", 0.93, 1.5),
  to("rings", 1, 1.25),
  // Our story, page by page.
  to("tale", 0.05, 1.25),
  to("tale", 0.44, 1.25),
  to("tale", 1.06, 1),
  to("tale", 1.62, 2, { read: chapter(1) }),
  to("tale", 2.06, 1),
  to("tale", 2.62, 2, { read: chapter(2) }),
  to("tale", 3.48, 1.25),
  to("tale", 3.69, 2, { read: chapter(3) }),
  to("tale", 4.2, 1),
  to("tale", 4.62, 2, { read: chapter(4) }),
  to("tale", 5.06, 1),
  to("tale", 5.85, 2, { read: chapter(5) }),
  // The invitation itself.
  to("letter", 0, 1.5),
  to("letter", 1, 2, { read: ".story article" }),
  to("left", 0.56, 2),
  to("left", 0.94, 1.75),
  to("date", 0.52, 1.25),
  to("date", 0.9, 1.75),
  to("plan", 0.5, 1),
  to("plan", 1.36, 1.5),
  to("plan", 1.72, 1.5, { read: ".program ol" }),
  // The way to the restaurant.
  to("road", 0.03, 1.25),
  to("road", 0.83, 3, { beat: true }),
  to("road", 0.93, 1),
  to("place", 0, 1),
  to("place", 1, 1.25),
  to("dress", 0.45, 1.75),
  to("dress", 1.02, 1.25),
  to("dress", 1.2, 1, { read: ".dress .heading" }),
  // The same day as a flight: the wreath, the date over the road...
  to("valley", 0.22, 2.5),
  to("valley", 0.9, 2),
  to("valley", 1.72, 1.5, { beat: true }),
  to("valley", 2.5, 2.25),
  // ...the five points of the programme: the car arrives with the beat, the words are read...
  ...PLAN.stops.flatMap(([from, till], k) => [
    to("valley", from + 0.02, 1.25, { beat: true }),
    to("valley", till, 1.25, { read: `.plate:nth-of-type(${k + 3}) h3` }),
  ]),
  // ...through the gate to the house, the silk, and up to the moon.
  to("valley", PLAN.gate, 1.25),
  to("valley", PLAN.house[0] + 0.08, 1.75, { beat: true }),
  to("valley", PLAN.house[1] - 0.04, 2, { read: ".plate.address" }),
  to("valley", PLAN.silk[0] + 0.1, 1.25, { beat: true }),
  to("valley", PLAN.silk[1] - 0.03, 2, { read: ".silken" }),
  to("valley", PLAN.end + 0.42, 1.75, { beat: true }),
  to("answer", 0, 2),
  to("answer", 1, 1.25),
  // With love.
  to("finale", -0.1, 2.25, { beat: true }),
  to("finale", 0, 3.5),
];

export type Show = "" | "dark" | "play" | "pause" | "away" | "end";
export type Film = { pause(): void; resume(): void; stop(): void };

/** The route measured on this very page: which bar belongs to which place. */
function survey() {
  const screen = tall(),
    end = document.documentElement.scrollHeight - innerHeight,
    { paddingTop, paddingBottom } = getComputedStyle(document.querySelector(".curtain")!),
    bars = [parseFloat(paddingTop), parseFloat(paddingBottom)],
    ids: number[] = [],
    x: number[] = [],
    y: number[] = [];
  let bar = OPENING;
  ROUTE.forEach(({ scene, at, bars: way, read, beat }, id) => {
    const [selector, clock] = SCENES[scene],
      el = document.querySelector<HTMLElement>(selector),
      box = el?.getBoundingClientRect();
    // A weak phone has no rings.
    if (!el || !box?.height) return;
    const letters = read
      ? [...document.querySelectorAll(read)].reduce((sum, text) => sum + (text.textContent?.length ?? 0), 0)
      : 0;
    // The words are being read while they appear, that is one bar.
    if (x.length) bar += Math.max(way, Math.ceil(2 * (letters / READING / BAR - 1)) / 2);
    if (beat) bar = Math.ceil(bar - 0.01);
    const place = clock(at, { el, top: box.top + scrollY, height: box.height, screen, bars });
    ids.push(id);
    x.push(bar);
    y.push(Math.max(y[y.length - 1] ?? 0, Math.min(end, place)));
  });
  return { ids, x, y, end: bar, place: line(x, y) };
}

export function direct(o: {
  /** Called on every frame in the dark, with the bar of the song. */
  dark(bar: number): void;
  /** The lids open: the first scene begins anew. */
  rewind(): void;
  /** How much of the film is over, 0 to 1. */
  done(part: number): void;
  state(show: Show): void;
}): Film {
  let raf = 0,
    timer = 0,
    last = 0,
    bar = UPBEAT,
    route: ReturnType<typeof survey> | undefined,
    shape = "",
    want = 0,
    pace = 1,
    foreign = 0,
    on = true,
    opened = false,
    over = false,
    lock: Promise<WakeLockSentinel | null> | undefined;

  const go = (top: number) => {
    want = top;
    window.scrollTo({ top, behavior: "instant" });
  };
  const outline = () => [document.documentElement.scrollHeight, tall(), innerWidth].join();
  function measure() {
    shape = outline();
    const old = route;
    route = survey();
    if (!old) return;
    // The page has changed its height (the rings have just been loaded, the phone was turned):
    // stay at the same moment of the same scene.
    let i = Math.max(0, old.x.filter((v) => v <= bar).length - 1);
    while (i && !route.ids.includes(old.ids[i])) i--;
    const now = route.ids.indexOf(old.ids[i]),
      span = (r: typeof old, n: number) => (r.x[n + 1] ?? r.x[n]) - r.x[n],
      part = Math.min(1, (bar - old.x[i]) / (span(old, i) || 1));
    if (bar >= OPENING) bar = route.x[now] + part * span(route, now);
  }
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    pace = Math.min(1, pace + dt / 0.7);
    // The song is the clock. After a stop the film slips back onto its beat, too gently to be seen.
    const heard = song.bar(),
      slip = heard === undefined ? 0 : ((((heard - bar) % 1) + 1.5) % 1) - 0.5;
    bar += (dt / BAR) * pace * (1 + Math.max(-0.08, Math.min(0.08, slip)));
    if (!opened) {
      o.dark(bar);
      if (bar < OPENING) return;
      opened = true;
      o.rewind();
      o.state("play");
    }
    // Somebody else moves the page, for instance the scroll bar: the guest leads now.
    if (shape !== outline()) measure();
    else if (Math.abs(scrollY - want) > Math.max(24, tall() * 0.05)) {
      if (++foreign > 2) return pause();
    } else foreign = 0;
    go(route!.place(bar));
    o.done((bar - OPENING) / (route!.end - OPENING));
    if (bar >= route!.end) finish();
  }
  function roll() {
    cancelAnimationFrame(raf);
    last = performance.now();
    raf = requestAnimationFrame(frame);
    // The screen must not go dark in the middle of the film.
    lock ??= navigator.wakeLock?.request("screen").catch(() => null);
  }
  function halt() {
    on = false;
    cancelAnimationFrame(raf);
    void lock?.then((held) => held?.release()).catch(() => {});
    lock = undefined;
  }
  function pause() {
    // In the dark there is nothing to stop at yet.
    if (!on || !opened) return;
    halt();
    o.state("pause");
  }
  function resume() {
    if (on || over) return;
    rest();
    route = survey();
    shape = outline();
    // The bar at which the camera passes the place that is on the screen now.
    let a = OPENING,
      b = route.end;
    for (let i = 0; i < 40; i++) {
      const middle = (a + b) / 2;
      if (route.place(middle) < scrollY) a = middle;
      else b = middle;
    }
    bar = b;
    want = scrollY;
    foreign = 0;
    pace = 0;
    on = true;
    o.state("play");
    roll();
  }
  function finish() {
    stop();
    o.state("end");
  }
  // A touch belongs to the guest: the page stops under the finger, buttons on the cards work as always.
  const own = (e: Event) => !!(e.target as Element | null)?.closest?.("[data-movie-key]");
  const touch = (e: Event) => {
    if (!own(e)) pause();
  };
  const key = (e: KeyboardEvent) => {
    if (!on || own(e) || ["Tab", "Shift", "Control", "Alt", "Meta"].includes(e.key)) return;
    if ([" ", "Enter"].includes(e.key)) e.preventDefault();
    pause();
  };
  // Whoever reads on by hand does not need the large button any more, the small one stays above.
  const moved = () => {
    if (!on) o.state(Math.abs(scrollY - want) > tall() * 0.6 ? "away" : "pause");
  };
  // The browser has let go of the screen while the guest was away.
  const seen = () => {
    if (document.hidden || !on || !opened) return;
    lock = undefined;
    roll();
  };
  const gestures = ["touchstart", "pointerdown", "wheel"];
  function stop() {
    if (over) return;
    over = true;
    halt();
    clearTimeout(timer);
    gestures.forEach((name) => removeEventListener(name, touch));
    removeEventListener("keydown", key);
    removeEventListener("scroll", moved);
    document.removeEventListener("visibilitychange", seen);
  }
  gestures.forEach((name) => addEventListener(name, touch, { passive: true }));
  addEventListener("keydown", key);
  addEventListener("scroll", moved, { passive: true });
  document.addEventListener("visibilitychange", seen);

  o.state("dark");
  timer = window.setTimeout(() => {
    // Behind the closed lids the page goes back to its first line and the song to its first note.
    rest();
    go(0);
    measure();
    song.again();
    roll();
  }, 620);
  return { pause, resume, stop };
}
