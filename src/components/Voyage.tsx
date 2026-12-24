/**
 * The second half of the invitation as one flight through a living valley: the wreath, the date,
 * the five points of the day, the gate, the house, the silk and the night sky.
 *
 * <Valley> is the picture behind the page, <Voyage> are the words over it. Both follow the
 * timetable in valley/plan.ts. While the valley is not ready, or when the phone or the network is
 * too weak for it, the painted scenes stay in its place.
 */
import { Fragment, useEffect, useRef, useState } from "react";
import { wedding } from "../config";
import { net, onWeaker, phone } from "../lib/device";
import { hand, special } from "../lib/letters";
import { pictures, stops } from "../lib/program";
import { PLAN, span, TRACK, within } from "../valley/plan";
import type { Voyage as Flight } from "../valley/voyage";
import { drop, follow, next } from "./frame";
import { tall } from "./screen";
import { Medallion } from "./World";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const typing = () => !!document.activeElement?.matches("input:not([type=radio]), textarea");
const [year, month, day] = wedding.date.slice(0, 10).split("-");
const STOPS = PLAN.stops,
  [H0, H1] = PLAN.house;

/** For checks only: ?valley=on or ?valley=off. */
const asked = () => new URLSearchParams(location.search).get("valley");
/** Can this phone fly at all? */
function able() {
  if (asked()) return asked() === "on";
  return !calm() && phone() > 1 && net() > 1 && "WebGL2RenderingContext" in window;
}

export function Valley({
  alive,
  onReady,
  words,
}: {
  alive: boolean;
  /** The valley may take the place of the painted scenes now. */
  onReady: (alive: boolean) => void;
  /** What is written in the valley itself. */
  words: { venue: string; hello: string; names: string[] };
}) {
  const box = useRef<HTMLDivElement>(null),
    [flight, set] = useState<Flight | null>(null),
    { venue, hello } = words,
    [he, she] = words.names;

  useEffect(() => {
    if (!able()) return;
    const controller = new AbortController(),
      { signal } = controller,
      canvas = box.current!.querySelector("canvas")!;
    let made: Flight | undefined;
    async function prepare() {
      const { embark } = await import("../valley/voyage");
      signal.throwIfAborted();
      const strong = phone() === 3;
      made = await embark({
        canvas,
        signal,
        strong,
        colors: wedding.colors,
        date: [day, month, year].join("."),
      });
      // As sharp as this phone can draw it without haste.
      const best = Math.min(devicePixelRatio || 1, strong ? 2 : 1.5),
        w = canvas.clientWidth,
        h = canvas.clientHeight;
      made.size(w, h, best);
      if (!asked()) {
        const ms = await made.cost();
        // Far too slow, for instance without a graphics chip: the painted scenes are better.
        if (ms > 150) throw new Error("slow");
        if (ms > 15) {
          made.size(w, h, Math.max(1, Math.round(best * Math.sqrt(15 / ms) * 20) / 20));
          // Not the size of the picture is slow but the number of flowers in it.
          if ((await made.cost()) > 18) made.thin(0.6);
          if ((await made.cost()) > 32) throw new Error("slow");
        }
      }
      set(made);
    }
    // While it is being prepared, the painted scenes do not fetch their pictures.
    const mark = box.current!.dataset;
    mark.wait = "";
    const timer = setTimeout(
      () =>
        prepare()
          .catch(() => {
            made?.leave();
            made = undefined;
          })
          .finally(() => delete mark.wait),
      1100,
    );
    return () => {
      delete mark.wait;
      clearTimeout(timer);
      controller.abort();
      set(null);
      made?.leave();
    };
  }, []);

  // The names, the restaurant and the greeting, in the language of the guest.
  useEffect(() => {
    if (!flight) return;
    let gone = false;
    const serif = '500 40px "Cormorant Infant"',
      own = "400 40px " + hand(he + she);
    void Promise.all(
      [
        [serif, venue],
        [serif, hello],
        [own, he + she],
        ['500 40px "Manrope"', "0123456789."],
      ].map(([font, text]) => document.fonts.load(font, text)),
    )
      .catch(() => {})
      .then(() => {
        if (!gone) flight.write(venue, hello, [he, she]);
      });
    return () => {
      gone = true;
    };
  }, [flight, venue, hello, he, she]);

  // The scenes change places only while the guest cannot see them.
  useEffect(() => {
    if (!flight || alive) return;
    const look = () => {
      const first = document.querySelector(".countdown");
      if (first && first.getBoundingClientRect().top > innerHeight * 1.05) onReady(true);
    };
    look();
    addEventListener("scroll", look, { passive: true });
    return () => removeEventListener("scroll", look);
  }, [flight, alive, onReady]);

  useEffect(() => {
    if (flight && alive) return fly(flight, box.current!);
  }, [flight, alive]);

  return (
    <div className="valley" ref={box} aria-hidden>
      <canvas />
      <i className="moon" />
    </div>
  );
}

/** Keeps the picture and the words together, frame by frame. */
function fly(flight: Flight, box: HTMLElement) {
  const get = <E extends HTMLElement = HTMLElement>(s: string) => document.querySelector<E>(s)!;
  const canvas = box.querySelector("canvas")!,
    moon = box.querySelector<HTMLElement>(".moon")!,
    track = get(".voyage"),
    scenes = track.querySelector<HTMLElement>(".scenes")!,
    ring = scenes.querySelector<HTMLElement>(".hoop")!,
    footer = get("footer"),
    moments = [...scenes.querySelectorAll<HTMLElement>("[data-at]")].map((el) => ({
      el,
      at: el.dataset.at!.split(" ").map(Number),
      turn: el.classList.contains("plate") ? 1 : 0,
      shown: -1,
    })),
    stop = new AbortController(),
    { signal } = stop;
  let last = 0,
    m = -9,
    aim = -9,
    moved = 0,
    seen = false,
    bars = 0,
    sharp = canvas.width / Math.max(1, canvas.clientWidth),
    late: number[] = [],
    tired = 0,
    thin = 1,
    saver: "" | "asking" | "yes" = "",
    before30 = 1,
    feast = -9999;

  function fit() {
    flight.size(canvas.clientWidth, canvas.clientHeight, sharp);
  }
  function words(now: Flight["draw"] extends (...a: never[]) => infer R ? R : never) {
    for (const x of moments) {
      const [from, to, edge = 0.1] = x.at,
        k = within(m, from, to, edge);
      if (k === x.shown) continue;
      x.shown = k;
      x.el.style.visibility = k > 0.004 ? "visible" : "hidden";
      x.el.style.opacity = k.toFixed(3);
      const before = m < from ? 1 - k : k - 1;
      // Cards turn over like pages, everything else floats up.
      x.el.style.transform = k === 1 ? "none" : x.turn ? `perspective(900px) rotateX(${(-34 * before).toFixed(2)}deg) translateY(${(26 * before).toFixed(1)}px)` : `translateY(${(22 * before).toFixed(1)}px)`;
    }
    // The words in the middle of the wreath stay in it while the camera comes closer.
    const k = within(m, 0.02, PLAN.ring[1] - 0.04, 0.16);
    ring.style.visibility = k > 0.004 ? "visible" : "hidden";
    if (k > 0.004) {
      ring.style.opacity = k.toFixed(3);
      ring.style.transform = `translate(${now.ring.x.toFixed(1)}px,${now.ring.y.toFixed(1)}px) scale(${(now.ring.size / 100).toFixed(4)})`;
    }
    moon.style.transform = `translate(${now.moon.x.toFixed(1)}px,${now.moon.y.toFixed(1)}px)`;
  }
  function frame(now: number) {
    const place = track.getBoundingClientRect(),
      end = footer.getBoundingClientRect().top,
      full = canvas.clientHeight;
    return () => show(now, place, end, full);
  }
  function show(now: number, place: DOMRect, end: number, full: number) {
    const high = tall(),
      // The valley dawns behind the letter that comes before it.
      dawn = 1 - span(place.top, high * 0.9, high * 1.5),
      see = dawn > 0 && end > 0 && !document.hidden;
    if (see !== seen) {
      seen = see;
      box.style.visibility = scenes.style.visibility = see ? "visible" : "hidden";
      late = [];
    }
    if (!see) {
      m = -9;
      return;
    }
    const gap = now - last;
    // A screen with 120 pictures a second does not need all of them, and a resting guest needs fewer still.
    const quiet = now - moved > 4000 && now - feast > 5000;
    if (gap < (typing() ? 45 : quiet ? 27 : 11)) return queue();
    last = now;
    const was = m;
    aim = (-place.top / place.height) * TRACK;
    // Somebody jumps far, for instance to the form: no need to fly through everything.
    m = Math.abs(aim - m) > 1.4 ? aim : m + (aim - m) * (1 - Math.exp(-Math.min(100, gap) * 0.0095));
    if (Math.abs(aim - m) < 0.0004) m = aim;
    if (m !== was) moved = now;
    const cover = Math.max(0, 1 - high / full);
    bars += (cover - bars) * (was === -9 ? 1 : 1 - Math.exp(-gap * 0.006));
    flight.cover(bars);
    box.style.opacity = Math.min(dawn, span(end, high * 0.15, high * 0.95)).toFixed(3);
    if (!flight.lost()) {
      const picture = flight.draw(m, now / 1000);
      words(picture);
      // The doors open, and the sky over the house joins the feast.
      if (was < H0 + 0.1 && m >= H0 + 0.1 && was > H0 - 0.7 && now - feast > 6000) {
        feast = now;
        [
          [-0.5, 0.62, 0.8, 0],
          [0.46, 0.7, 0.9, 0.45],
          [0, 0.8, 1.05, 1.05],
        ].forEach(([x, y, wide, wait], i) => flight.launch(x, y, wide, i === 2, wait));
      }
    }
    watch(gap, quiet);
    queue();
  }
  /** Too many late pictures: they get coarser first, then the meadow thinner. */
  function watch(gap: number, quiet: boolean) {
    if (quiet || gap > 400 || asked()) return;
    late.push(gap);
    if (late.length < 45) return;
    const middle = late.sort((a, b) => a - b)[22],
      quick = late.filter((ms) => ms < 21).length;
    late = [];
    // Exactly 30 pictures a second: either the phone saves its battery, or it is just too slow
    // for 60. A coarser picture tells: when nothing changes, it was the battery.
    if (middle > 31 && middle < 36 && quick < 4) {
      if (saver === "yes") return;
      if (saver === "asking") {
        saver = "yes";
        sharp = before30;
        return fit();
      }
      if (sharp > 1) {
        saver = "asking";
        before30 = sharp;
        sharp = Math.max(1, sharp * 0.75);
        return fit();
      }
    }
    if (saver === "asking") saver = "";
    tired = middle > 21 ? tired + 1 : 0;
    if (tired < 2) return;
    tired = 0;
    weaker();
  }
  function weaker() {
    if (sharp > 1) {
      sharp = Math.max(1, sharp * 0.82);
      fit();
    } else flight.thin((thin *= 0.7));
  }
  const queue = () => next(frame);

  // ---- The hand of the guest --------------------------------------------------------------------
  const spot = (x: number, y: number) => {
    const b = canvas.getBoundingClientRect();
    return [((x - b.left) / b.width) * 2 - 1, 1 - ((y - b.top) / b.height) * 2] as const;
  };
  const own = (e: Event) => (e.target as Element | null)?.closest?.("a, button, input, textarea, label, article, header");
  let from: [number, number] | undefined,
    before: [number, number, number] = [0, 0, 0];
  function trace(x: number, y: number, touch: boolean) {
    if (!seen) return;
    const now = performance.now(),
      way = Math.hypot(x - before[0], y - before[1]),
      [u, v] = spot(x, y);
    if (Math.abs(u) > 1.05) return;
    if (way > 7) {
      const speed = way / Math.max(8, now - before[2]);
      before = [x, y, now];
      if (touch) flight.sprinkle(u, v, Math.min(4, 1 + Math.round(way / 14)));
      flight.stroke(u, v, Math.min(1, 0.25 + speed * 0.5));
    }
  }
  const on = <K extends keyof WindowEventMap>(name: K, run: (e: WindowEventMap[K]) => void) =>
    addEventListener(name, run, { passive: true, signal });
  on("pointerdown", (e) => {
    from = own(e) ? undefined : [e.clientX, e.clientY];
    before = [e.clientX, e.clientY, performance.now()];
    if (from && seen) {
      const [u, v] = spot(...from);
      if (Math.abs(u) < 1.05) {
        flight.sprinkle(u, v, 9);
        flight.stroke(u, v, 1);
      }
    }
  });
  on("touchmove", (e) => trace(e.touches[0].clientX, e.touches[0].clientY, true));
  on("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    trace(e.clientX, e.clientY, e.buttons > 0);
    const [u, v] = spot(e.clientX, e.clientY);
    flight.tilt(Math.max(-1, Math.min(1, u)) * 0.5, Math.max(-1, Math.min(1, v)) * 0.4);
  });
  on("pointercancel", () => (from = undefined));
  // A tap on the night sky launches a firework there.
  on("pointerup", (e) => {
    if (!from || !seen || Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 12) return;
    from = undefined;
    const [u, v] = spot(e.clientX, e.clientY);
    if (Math.abs(u) > 1 || v < -0.55 || !flight.dark()) return;
    feast = performance.now();
    flight.launch(u, v, 0.75 + 0.35 * Math.random(), Math.random() < 0.34);
    queue();
  });
  // Tilting the phone moves the camera, where the browser allows it without asking.
  let level: [number, number] | undefined;
  on("deviceorientation", (e) => {
    if (e.gamma === null || e.beta === null || !seen) return;
    level ??= [e.gamma, e.beta];
    // The usual way of holding the phone changes slowly.
    level[0] += (e.gamma - level[0]) * 0.012;
    level[1] += (e.beta - level[1]) * 0.012;
    const lean = (v: number) => Math.max(-1, Math.min(1, v / 16));
    flight.tilt(lean(e.gamma - level[0]), lean(e.beta - level[1]));
  });
  // An answer has reached the moon: the whole sky is glad.
  addEventListener(
    "s4-celebrate",
    () => {
      feast = performance.now();
      [
        [0, 0.62, 1.3, 1, 0],
        [-0.55, 0.4, 0.8, 0, 0.5],
        [0.55, 0.5, 0.85, 0, 0.8],
        [-0.3, 0.74, 0.8, 0, 1.3],
        [0.35, 0.78, 0.9, 1, 1.7],
        [0, 0.5, 1, 0, 2.2],
      ].forEach(([x, y, wide, love, wait]) => flight.launch(x, y, wide, !!love, wait));
      queue();
    },
    { signal },
  );
  canvas.addEventListener("webglcontextlost", (e) => e.preventDefault(), { signal });
  canvas.addEventListener("webglcontextrestored", () => (flight.restore(), queue()), { signal });

  const forget = onWeaker(weaker),
    shape = new ResizeObserver(() => {
      fit();
      queue();
    });
  shape.observe(canvas);
  on("scroll", () => (moved = performance.now()));
  document.addEventListener("visibilitychange", queue, { signal });
  const leave = follow(frame);
  return () => {
    stop.abort();
    leave();
    drop(frame);
    forget();
    shape.disconnect();
  };
}

/** Seconds until the celebration. */
export function useLeft() {
  const [seconds, set] = useState(0);
  useEffect(() => {
    const tick = () => set(Math.max(0, Math.floor((+new Date(wedding.date) - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return [86400, 3600, 60, 1].map((size, i) => Math.floor(seconds / size) % [100000, 24, 60, 60][i]);
}
const two = (n: number) => String(n).padStart(2, "0");

export function Voyage({
  words: d,
  weekday,
  venue,
  calendar,
}: {
  words: Record<"left" | "units" | "save" | "plan" | "events" | "place" | "hall" | "address" | "map" | "dress" | "palette", string>;
  weekday: string;
  venue: string;
  calendar: string;
}) {
  const left = useLeft(),
    units = d.units.split("|"),
    events = d.events.split("|");
  return (
    <section className="voyage" id="invite" style={{ "--track": TRACK } as React.CSSProperties}>
      <div className="scenes">
        <div className="hoop">
          <div>
            <h3>{d.left}</h3>
            <b>{left[0]}</b>
            <span>{units[0]}</span>
            <div className="hours">
              {left.slice(1).map((n, i) => (
                <i key={i}>
                  {two(n)}
                  <small>{units[i + 1]}</small>
                </i>
              ))}
            </div>
          </div>
        </div>
        <div className="moment evening" data-at={`${PLAN.date[0] + 0.12} ${PLAN.date[1] - 0.06}`}>
          <p>
            {weekday} · {wedding.schedule[0]}
          </p>
          <a
            className="btn"
            href={calendar}
            target={calendar.startsWith("/") ? undefined : "_blank"}
            rel="noreferrer"
          >
            {d.save} ↗
          </a>
        </div>
        <h2 className={"moment above" + (special(d.plan) ? " plain" : "")} data-at={`${STOPS[0][0] - 0.12} ${STOPS[4][1]}`}>
          {d.plan}
        </h2>
        {stops.map(
          (points, k) =>
            points.length > 0 && (
              <div
                className="moment plate"
                key={k}
                data-stop={k}
                data-at={`${STOPS[k][0] - 0.08} ${STOPS[k][1] + 0.02} .13`}
              >
                {points.map((i) => (
                  <Fragment key={i}>
                    <Medallion kind={pictures[i]} />
                    <div>
                      <time>{wedding.schedule[i]}</time>
                      <h3>{events[i]}</h3>
                    </div>
                  </Fragment>
                ))}
                <ol aria-hidden>
                  {wedding.schedule.map((time, i) => (
                    <li key={i} className={points.includes(i) ? "now" : i < points[0] ? "past" : undefined}>
                      {time}
                    </li>
                  ))}
                </ol>
              </div>
            ),
        )}
        <div className="moment plate address" data-at={`${H0 + 0.02} ${H1} .16`}>
          <small>{d.place}</small>
          <h2>«{venue}»</h2>
          <p>
            {d.hall}
            <br />
            {d.address}
          </p>
          <a className="btn" href={wedding.map} target="_blank" rel="noreferrer">
            <img src="/2gis.webp" alt="2ГИС" width="26" height="26" /> {d.map} ↗
          </a>
        </div>
        <div className="moment silken" data-at={`${PLAN.silk[0] - 0.04} ${PLAN.silk[1]} .14`}>
          <h2 className={special(d.dress) ? "plain" : undefined}>{d.dress}</h2>
          <p>{d.palette}</p>
          <div>
            {wedding.colors.map((color) => (
              <i key={color} style={{ background: color }} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
