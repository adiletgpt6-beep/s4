import { useEffect, useRef } from "react";
import { onWeaker, phone } from "../lib/device";
import { drop, next } from "./frame";
import { tall } from "./screen";
import { taleLight } from "./taleLight";
import { clamp, ramp, SPAN, storyTime } from "./taleTime";

const digits = "0123456789".split("");

// Our story, told by light: sparks draw a rose, a book, a sunrise and a heart,
// the film joins in between, and the year rolls on by itself.
export default function Tale({
  heading,
  names,
  chapters,
  light,
}: {
  heading: string;
  names: string;
  chapters: [string, string, string][];
  light: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const track = ref.current!,
      sheet = canvas.current!,
      strength = phone();
    track.classList.add("live");
    // The weaker the phone, the fewer sparks, and the more pictures the work on them is spread over.
    const sparks = taleLight(sheet, [2800, 6500, 9000][strength - 1], 5 - strength),
      relax = onWeaker(() => sparks?.resize());
    track.classList.toggle("lit", !!sparks);
    const find = (selector: string) => [...track.querySelectorAll<HTMLElement>(selector)],
      pages = find(".page"),
      reached = pages.map(() => NaN),
      words = pages.map((page) => [...page.querySelectorAll<HTMLElement>("p span")].map((el) => ({ el, shown: -1 }))),
      wheels = find(".year i"),
      [title] = find(".tale-title"),
      [year] = find(".year"),
      [thread] = find(".thread"),
      knots = find(".thread i"),
      years = chapters.map(([y]) => Number(y));
    let near = false,
      eased = NaN;
    const born = performance.now();
    function frame(now: number) {
      const box = track.getBoundingClientRect(),
        high = tall(),
        goal = storyTime(box.top, box.height, high);
      // A little inertia makes the sparks feel alive under the finger.
      eased = Math.abs(goal - eased) < 1.5 ? eased + (goal - eased) * 0.16 : goal;
      return () => tell(eased, (now - born) / 1000, box.top < high * -0.3 && (light || box.bottom > high * 1.2));
    }
    function tell(u: number, time: number, whole: boolean) {
      sparks?.draw(u, time);
      if (sparks?.lost()) track.classList.remove("lit");
      sheet.style.opacity = String(ramp(u, -1.1, -0.7));
      // Its soft edges are drawn only while they can be seen.
      track.classList.toggle("whole", whole);

      const shown = ramp(u, -0.35, 0.05) * (1 - ramp(u, 0.45, 0.7));
      title.style.opacity = String(shown);
      title.style.transform = `translateY(${(1 - ramp(u, -0.35, 0.05)) * 40 - ramp(u, 0.45, 0.7) * 40}px)`;
      pages.forEach((page, i) => {
        // Chapter one follows the title, the last one stays.
        const from = i + 0.72 + (i === 2 ? 0.42 : i === 3 ? 0.14 : 0),
          to = i + 1.66 + (i === 2 ? 0.06 : 0),
          come = ramp(u, from, from + 0.16),
          go = i === pages.length - 1 ? 0 : ramp(u, to, to + 0.13),
          show = come * (1 - go);
        page.style.visibility = show ? "visible" : "hidden";
        // Hidden pages and finished lines cost nothing.
        if (!show) return;
        page.style.opacity = String(show);
        page.style.transform = `translateY(${(1 - come) * 26 - go * 26}px)`;
        const list = words[i],
          reach = clamp((u - from - 0.02) / 0.3) * (list.length + 5);
        if (reach === reached[i]) return;
        reached[i] = reach;
        list.forEach((word, n) => {
          const k = clamp((reach - n) / 5);
          if (k === word.shown) return;
          word.shown = k;
          word.el.style.opacity = String(k);
          word.el.style.transform = `translateY(${(1 - k) * 12}px)`;
        });
      });
      // The year rolls like an old counter while the pages of the book turn.
      let value = years[0];
      for (let i = 1; i < years.length; i++) {
        const at = i + 0.72;
        value += (years[i] - years[i - 1]) * ramp(u, at - (i === 2 ? 0 : 0.1), at + (i === 2 ? 0.78 : 0.25));
      }
      let carry = value;
      for (let k = 0; k < wheels.length; k++) {
        const wheel = wheels[wheels.length - 1 - k],
          turn = k ? Math.floor(value / 10 ** k) + Math.max(0, carry - 9) : value;
        carry = ((turn % 10) + 10) % 10;
        wheel.style.transform = `translateY(${(-carry * 100) / 11}%)`;
      }
      year.style.opacity = thread.style.opacity = String(ramp(u, 0.68, 0.9));
      thread.style.setProperty("--done", String(clamp((u - 0.8) / (SPAN - 1.1))));
      knots.forEach((knot, i) => knot.classList.toggle("lit", u > i + 0.78));
      if (near) next(frame);
    }
    // Draw only while the story is on or near the screen.
    const watch = new IntersectionObserver(
      ([entry]) => {
        near = entry.isIntersecting && !document.hidden;
        if (near) next(frame);
      },
      { rootMargin: "30% 0px" },
    );
    watch.observe(track);
    const wake = () => {
      if (document.hidden) near = false;
      else {
        watch.unobserve(track);
        watch.observe(track);
      }
    };
    const resize = () => sparks?.resize();
    document.addEventListener("visibilitychange", wake);
    addEventListener("resize", resize);
    return () => {
      relax();
      near = false;
      drop(frame);
      watch.disconnect();
      document.removeEventListener("visibilitychange", wake);
      removeEventListener("resize", resize);
      track.classList.remove("live", "lit", "whole");
    };
  }, [chapters, light]);
  return (
    <div className="tale" ref={ref} style={{ "--count": SPAN } as React.CSSProperties}>
      <div className="tale-stage">
        <canvas ref={canvas} aria-hidden />
        <div className="tale-title">
          <h2>{heading}</h2>
          <span>{names}</span>
        </div>
        <div className="year" aria-hidden>
          {[0, 1, 2, 3].map((k) => (
            <span key={k}>
              <i>
                {[...digits, "0"].map((n, at) => (
                  <b key={at}>{n}</b>
                ))}
              </i>
            </span>
          ))}
        </div>
        <div className="pages">
          {chapters.map(([year, title, text], i) => (
            <div className="page" key={i}>
              <b className="date">{year}</b>
              <h3>{title}</h3>
              <p>
                {text.split(" ").map((word, n) => (
                  <span key={n}>{word} </span>
                ))}
              </p>
            </div>
          ))}
        </div>
        <div className="thread" aria-hidden>
          {chapters.map((_, i) => (
            <i key={i} />
          ))}
        </div>
      </div>
    </div>
  );
}
