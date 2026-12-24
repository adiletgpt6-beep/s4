import { onWeaker, phone, sharpness } from "../lib/device";
import { useEffect, useRef } from "react";
import { tall } from "./screen";
import { paint } from "./sky";

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const span = (v: number, a: number, b: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// One sky stretches behind every page from morning to midnight.
export function Sky({ light, alive }: { light: boolean; alive: boolean }) {
  const ref = useRef<HTMLDivElement>(null),
    // The valley has a sky of its own: this one is left to the first scene.
    away = useRef(alive);
  useEffect(() => {
    away.current = alive;
  }, [alive]);
  useEffect(() => {
    const box = ref.current!,
      canvas = box.querySelector("canvas")!,
      still = calm(),
      sky = light ? undefined : paint(canvas);
    if (phone() < 3) sky?.coarser();
    const relax = onWeaker(() => sky?.coarser());
    if (!sky) canvas.style.display = "none";
    const get = (s: string) => document.querySelector<HTMLElement>(s)!;
    const hero = get(".hero"),
      first = get(".countdown"),
      footer = get("footer");
    const hours: [HTMLElement, number][] = [
      [first, 0],
      [get(".program"), 0.36],
      [get(".venue"), 0.5],
      [get(".dress"), 0.7],
      [get(".night"), 1],
    ];
    let raf = 0,
      last = 0,
      slow = 0;
    function draw(now: number) {
      raf = 0;
      const vh = tall(),
        start = first.getBoundingClientRect().top,
        end = footer.getBoundingClientRect().top;
      // The same sky opens the invitation: golden evening turns to night over the couple.
      const prologue = still ? 0 : -hero.getBoundingClientRect().top / vh;
      const evening = still ? 0 : 1 - span(prologue, 0.96, 1.28);
      const shown = Math.max(
        evening,
        away.current ? 0 : (1 - span(start, vh * 0.3, vh)) * span(end, vh * 0.2, vh),
      );
      box.style.opacity = String(shown);
      box.style.visibility = shown ? "visible" : "hidden";
      if (!shown || document.hidden) return;
      let day = 0;
      hours.forEach(([el, hour], i) => {
        const top = el.getBoundingClientRect().top;
        if (i) day = mix(day, hour, i === 4 ? span(top, vh * 0.1, -vh * 0.5) : span(top, vh * 0.75, -vh * 0.05));
      });
      if (evening) day = 0.5 + 0.5 * span(prologue, 0.08, 0.78);
      box.style.setProperty("--day", String(day));
      box.style.setProperty("--night", String(span(day, 0.55, 1)));
      if (!sky) return;
      if (now - last > 30) {
        const dt = now - last;
        if (dt < 200) slow = dt > 48 ? slow + 1 : Math.max(0, slow - 0.5);
        if (slow > 24) {
          sky.coarser();
          slow = 0;
        }
        last = now;
        sky.draw(still ? 8 : now * 0.001, day, evening ? prologue : -start / vh);
      }
      if (!still) queue();
    }
    function queue() {
      if (!raf) raf = requestAnimationFrame(draw);
    }
    queue();
    const observer = new ResizeObserver(queue);
    observer.observe(document.body);
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    document.addEventListener("visibilitychange", queue);
    return () => {
      relax();
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      document.removeEventListener("visibilitychange", queue);
    };
  }, [light]);
  return (
    <div className="sky" ref={ref} aria-hidden>
      <i className="dusk" />
      <canvas />
    </div>
  );
}

// The newlyweds in their open car. The painted car hides everything below the seats.
export function Car() {
  return (
    <div className="couple">
      <svg viewBox="0 0 100 100" aria-hidden>
        <path
          className="veil"
          d="M37 21C27 20 21 27 11 24C16 30 8 33 2 32C11 40 27 39 38 35Z"
          fill="#fffdf6"
          stroke="#dbcdb8"
          strokeWidth=".6"
        />
        <path d="M32 46Q33 33 39 33T46 46Z" fill="#fffaf0" stroke="#dccdb6" strokeWidth=".6" />
        <path d="M33 27Q31 18 39 17Q46 18 44 26Q42 33 35 32Z" fill="#5b3524" />
        <ellipse cx="40.5" cy="25.5" rx="4.6" ry="5.4" fill="#f5cfb0" />
        <path d="M35 24Q37 18 44 21Q42 24 35 24" fill="#5b3524" />
        <path d="M34 19q2-3 4-1q3-2 4 1q-4 2-8 0" fill="#f6b7ae" />
        <circle cx="43" cy="28" r="1" fill="#e98e84" opacity=".7" />
        <path d="M46 46Q47 32 53 32T61 46Z" fill="#2f3148" />
        <path d="M53 33l2.5 7 2-6.5z" fill="#fff" />
        <ellipse cx="54.5" cy="25" rx="4.7" ry="5.6" fill="#efc39f" />
        <path d="M48.500 25Q47 17 54 16.500Q61 16.500 59.500 22Q55 20 51.500 22.500L50.500 27Z" fill="#33211b" />
      </svg>
      <div className="sprite car" />
    </div>
  );
}

type Mote = {
  kind: "star" | "heart" | "paper";
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
  spin: number;
  color: string;
};
// [section, screens scrolled past its top, x, y, loop the loop]
const route: [string, number, number, number, number?][] = [
  [".countdown", -0.6, -0.25, 0.7],
  [".countdown", 0.15, 0.22, 0.87],
  [".countdown", 1, 0.6, 0.85],
  [".calendar", 0.5, 0.24, 0.92],
  [".calendar", 0.9, 0.72, 0.92],
  [".program", 0.45, 0.24, 0.6],
  [".program", 1.2, 0.28, 0.92],
  [".program", 1.75, 0.76, 0.92],
  [".trip", -0.4, 0.5, 0.35],
  [".trip", 1, 0.5, 0.6],
  [".dress", -0.45, 1.25, 0.6],
  [".dress", 0.45, 0.8, 0.5],
  [".dress", 1.3, 0.24, 0.47],
  [".night", 0.05, 0.2, 0.36],
  [".night", 0.5, 0.72, 0.17, 1],
  [".reply", -0.24, 0.76, 0.15],
  [".reply", 0, 1.3, 0.05],
  ["footer", 0, 1.3, 0.05],
];
export function Traveller() {
  const canvasRef = useRef<HTMLCanvasElement>(null),
    carRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (calm()) return;
    const canvas = canvasRef.current!,
      car = carRef.current!,
      ctx = canvas.getContext("2d")!;
    const stops = route.map(
      ([s, ...rest]) => [document.querySelector<HTMLElement>(s)!, ...rest] as const,
    );
    const map = document.querySelector<HTMLElement>(".trip")!,
      driver = map.querySelector<HTMLElement>(".couple")!;
    let motes: Mote[] = [],
      raf = 0,
      x = -200,
      y = 400,
      tilt = 0,
      side = 1,
      last = 0,
      shed = 0,
      trick = -1e5,
      fresh = true;
    const spray = (kind: Mote["kind"], n: number, power: number) => {
      const palette =
        kind === "heart"
          ? ["#f27f83", "#ffb3a7", "#e5586b"]
          : ["#ffd985", "#fff6d6", "#f4a3a0", "#b8a6ef", "#c8d79b"];
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2,
          v = power * (0.3 + Math.random());
        motes.push({
          kind,
          x,
          y: y - 12,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - power * 0.6,
          life: 1,
          size: 4 + Math.random() * 5,
          spin: Math.random() * 6,
          color: palette[i % palette.length],
        });
      }
    };
    function draw(now: number) {
      raf = 0;
      if (document.hidden) return;
      const dt = Math.min(48, now - last) / 16.7;
      last = now;
      const w = canvas.clientWidth,
        h = canvas.clientHeight,
        dpr = sharpness();
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      const left = canvas.getBoundingClientRect().left;
      // Where does the route put the car for this scroll position?
      const passed = stops.map(([el, at]) => {
        const r = el.getBoundingClientRect();
        return -r.top - at * h;
      });
      let i = passed.findIndex((d) => d < 0) - 1;
      if (i === -2) i = stops.length - 1;
      const a = stops[Math.max(0, i)],
        b = stops[Math.min(stops.length - 1, Math.max(0, i + 1))];
      const j = Math.max(0, i);
      const raw =
        i < 0 || a === b ? 0 : passed[j] / Math.max(1, passed[j] - passed[j + 1]);
      const t = span(raw, 0, 1);
      let tx = mix(a[2], b[2], t) * w,
        ty = mix(a[3], b[3], t) * h,
        roll = b[4] ? raw : 0;
      const stunt = (now - trick) / 1500;
      if (stunt < 1) roll = span(stunt, 0, 1);
      const angle = roll * Math.PI * 2;
      tx += Math.sin(angle) * w * 0.17;
      ty += (1 - Math.cos(angle)) * w * (stunt < 1 ? 0.12 : -0.02);
      // On the map the painted car takes over exactly where this one lands.
      const m = map.getBoundingClientRect(),
        seat = driver.getBoundingClientRect();
      const land = Math.min(
        1 - span(m.top, h * 0.12, h * 0.5),
        span(m.bottom, h * 0.62, h * 0.95),
      );
      tx = mix(tx, seat.left - left + seat.width / 2, land);
      ty = mix(ty, seat.top + seat.height / 2, land);
      const ease = fresh ? 1 : 1 - Math.exp(-dt * (land > 0.5 ? 0.3 : 0.12));
      const dx = (tx - x) * ease,
        dy = (ty - y) * ease;
      fresh = false;
      x += dx;
      y += dy;
      if (Math.abs(dx) > 0.7) side = Math.sign(dx);
      if (stunt < 1) side = 1;
      const speed = Math.hypot(dx, dy);
      const lean = Math.max(-24, Math.min(24, (dy / (Math.abs(dx) + 2)) * 22)) * side;
      tilt += (lean - tilt) * 0.14 * dt;
      const scale = mix(1, (seat.width || 60) / (w * 0.27), land);
      car.style.opacity = land > 0.97 ? "0" : "1";
      driver.style.opacity = land > 0.97 ? "1" : "0";
      car.style.pointerEvents = land > 0.5 ? "none" : "";
      car.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) rotate(${tilt - (roll * 360 * (roll < 1 ? 1 : 0))}deg) scale(${scale * side},${scale})`;
      shed += speed;
      if (shed > 13 && land < 0.6 && motes.length < 220) {
        shed = 0;
        motes.push({
          kind: "star",
          x: x - side * w * 0.1,
          y: y + 6 + Math.random() * 12,
          vx: -side * 0.2,
          vy: 0.15,
          life: 1,
          size: 2 + Math.random() * 4,
          spin: 0,
          color: "#fff1b8",
        });
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      motes = motes.filter((p) => p.life > 0);
      for (const p of motes) {
        p.life -= dt * (p.kind === "paper" ? 0.006 : 0.014);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === "paper") {
          p.vx *= 0.975;
          p.vy = Math.min(2.4, p.vy + 0.09 * dt);
        }
        if (p.kind === "heart") p.vy *= 0.97;
        p.spin += 0.09 * dt;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.globalAlpha = clamp(p.life * 1.6);
        ctx.fillStyle = p.color;
        const z = p.size;
        if (p.kind === "star") {
          ctx.shadowColor = "#ffb84d";
          ctx.shadowBlur = light(z);
          ctx.beginPath();
          for (let k = 0; k < 8; k++) {
            const r = k % 2 ? z * 0.28 : z,
              q = (k * Math.PI) / 4;
            ctx.lineTo(Math.cos(q) * r, Math.sin(q) * r);
          }
          ctx.fill();
        } else if (p.kind === "heart") {
          ctx.rotate(Math.sin(p.spin) * 0.3);
          ctx.beginPath();
          ctx.moveTo(0, z);
          ctx.bezierCurveTo(-z * 2, -z * 0.4, -z * 0.8, -z * 1.6, 0, -z * 0.5);
          ctx.bezierCurveTo(z * 0.8, -z * 1.6, z * 2, -z * 0.4, 0, z);
          ctx.fill();
        } else {
          ctx.rotate(p.spin);
          ctx.scale(1, Math.cos(p.spin * 2.3));
          ctx.fillRect(-z / 2, -z / 3, z, z * 0.66);
        }
        ctx.restore();
      }
      if (motes.length || Math.hypot(tx - x, ty - y) > 0.5 || stunt < 1 || Math.abs(tilt) > 0.4)
        wake();
    }
    const light = (z: number) => (z > 4 && phone() === 3 ? 6 : 0);
    function wake() {
      if (!raf) raf = requestAnimationFrame(draw);
    }
    const greet = () => {
      spray("heart", 9, 1.7);
      trick = performance.now();
      wake();
    };
    const party = () => {
      spray("paper", 130, 7);
      greet();
    };
    car.addEventListener("click", greet);
    window.addEventListener("s4-celebrate", party);
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake);
    document.addEventListener("visibilitychange", wake);
    wake();
    return () => {
      cancelAnimationFrame(raf);
      car.removeEventListener("click", greet);
      window.removeEventListener("s4-celebrate", party);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
      document.removeEventListener("visibilitychange", wake);
    };
  }, []);
  return (
    <div className="flightdeck" aria-hidden>
      <canvas ref={canvasRef} />
      <div className="traveller" ref={carRef}>
        <Car />
      </div>
    </div>
  );
}

type Pose = [x: number, y: number, turn?: number];
// The camera stands still (the scene is pinned) while props glide in from beyond
// the frame, linger with a slow drift and leave past the other edge.
export function Scene({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (calm()) return;
    const stage = ref.current!,
      track = stage.parentElement!;
    const props = Array.from(stage.querySelectorAll<HTMLElement>("[data-fly]")).map(
      (el) => ({ el, ...(JSON.parse(el.dataset.fly!) as Flight) }),
    );
    track.classList.add("pinned");
    let raf = 0;
    function update() {
      raf = 0;
      const vh = tall(),
        w = stage.clientWidth,
        u = -track.getBoundingClientRect().top / vh;
      if (u < -1.1 || u > track.offsetHeight / vh + 0.1) return;
      for (const { el, from, to, at, drift } of props) {
        const come = 1 - clamp((u - at[0]) / (at[1] - at[0])),
          go = to ? clamp((u - at[2]) / (at[3] - at[2])) : 0;
        // Arrive softly, with a slight overshoot; leave gathering speed.
        const a = come ** 3 - 0.35 * come * come * (1 - come),
          b = go * go;
        const x = from[0] * a + (to?.[0] ?? 0) * b + drift * (at[1] - u),
          y = from[1] * a + (to?.[1] ?? 0) * b,
          turn = (from[2] ?? 0) * a + (to?.[2] ?? 0) * b;
        el.style.transform = `translate3d(${x * w}px,${y * vh}px,0) rotate(${turn}deg)`;
        el.style.visibility = come === 1 || go === 1 ? "hidden" : "";
      }
      stage.querySelectorAll<HTMLElement>("[data-fit]").forEach((el) => {
        const room = vh - 76 - Number(el.dataset.fit) * vh;
        el.style.scale = String(Math.min(1, room / el.offsetHeight));
      });
    }
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    const observer = new ResizeObserver(queue);
    observer.observe(stage);
    observer.observe(document.body);
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, []);
  return (
    <div className="scene" ref={ref}>
      {children}
    </div>
  );
}
type Flight = { from: Pose; to?: Pose; at: number[]; drift: number };
export function Fly({
  className = "",
  children,
  from,
  to,
  at,
  drift = 0,
}: Partial<Flight> & {
  from: Pose;
  at: number[];
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={"fly " + className}
      data-fly={JSON.stringify({ from, to, at, drift })}
      aria-hidden={children ? undefined : true}
    >
      {children}
    </div>
  );
}

// Hangs its children from two ribbons. A tap or a quick scroll sets them swinging.
export function Swing({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (calm()) return;
    const el = ref.current!;
    let angle = 0,
      speed = 0,
      raf = 0,
      page = scrollY;
    function step() {
      raf = 0;
      speed += -angle * 0.0042 - speed * 0.014;
      angle += speed;
      el.style.transform = `rotate(${angle}deg)`;
      if (Math.abs(angle) + Math.abs(speed) * 12 > 0.03) wake();
    }
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(step);
    };
    const tap = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      speed += e.clientX < r.left + r.width / 2 ? -0.55 : 0.55;
      wake();
    };
    const scroll = () => {
      const v = scrollY - page;
      page = scrollY;
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      speed = Math.max(-0.7, Math.min(0.7, speed + v * 0.0011));
      wake();
    };
    el.addEventListener("pointerdown", tap);
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointerdown", tap);
      window.removeEventListener("scroll", scroll);
    };
  }, []);
  return (
    <div className="swing" ref={ref}>
      <i className="ribbon" />
      <i className="ribbon" />
      {children}
    </div>
  );
}

// The programme is a parchment that unrolls under the guest's finger.
export function Scroll({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const track = ref.current!,
      roll = track.querySelector<HTMLElement>(".roll")!,
      paper = track.querySelector<HTMLElement>(".paper")!,
      inner = paper.firstElementChild as HTMLElement;
    if (calm()) return;
    track.classList.add("live");
    let raf = 0;
    function update() {
      raf = 0;
      const r = track.getBoundingClientRect(),
        vh = tall(),
        full = inner.offsetHeight;
      const come = 1 - clamp(-r.top / vh / 0.5);
      roll.style.translate = come ** 3 * 125 + "% 0";
      roll.style.visibility = come === 1 ? "hidden" : "";
      const open = span(-r.top, vh * 0.4, vh * 1.35);
      paper.style.height = full * open + "px";
      const fit = Math.min(1, (vh * 0.86 - 110) / full);
      roll.style.setProperty("--fit", String(fit));
      // Scaling leaves the layout as it was: without this a low screen would lose the roll too early.
      roll.style.marginBottom = (fit - 1) * full * open + "px";
      track.querySelectorAll<HTMLElement>("li").forEach((li) =>
        li.classList.toggle("seen", li.offsetTop + li.offsetHeight * 0.6 < full * open),
      );
    }
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    const observer = new ResizeObserver(queue);
    observer.observe(inner);
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, []);
  return (
    <div className="unroll" ref={ref}>
      <div className="roll">
        <i className="rod" />
        <div className="paper">
          <article>{children}</article>
        </div>
        <i className="rod" />
      </div>
    </div>
  );
}
const drawings = [
  // Welcome bouquet
  <g key="0">
    <path d="M24 33L31 55h3L41 33Z" fill="#f6dfb4" />
    <path d="M26 41l12 4M27 45l9 3" stroke="#c98f4a" />
    <path d="M15 27q-6-2-7-9 8 0 10 6M49 27q6-2 7-9-8 0-10 6M32 14q-4-5 0-10 4 5 0 10" fill="#9fae62" />
    {[[22, 27], [42, 27], [32, 31], [26, 18], [38, 18]].map(([x, y], i) => (
      <g key={i}>
        <circle cx={x} cy={y} r="7" fill={["#f3a6a0", "#fff1d8", "#d9695c", "#fff1d8", "#f3a6a0"][i]} />
        <path d={`M${x - 3} ${y}q3-5 6 0q-1 4-4 3q-2-2 1-3`} />
      </g>
    ))}
    <path d="M32 45q-8-6-9 0t9 0q8-6 9 0t-9 0" fill="#d9695c" />
  </g>,
  // Flower arch
  <g key="1">
    <path d="M16 52V28a16 16 0 0 1 32 0v24" strokeWidth="2" stroke="#7c8a45" />
    {[
      [16, 44], [15, 34], [18, 23], [25, 15], [34, 12], [42, 17], [47, 26], [49, 36], [48, 46],
    ].map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r="4.200" fill={["#f3a6a0", "#fff4df", "#e88b7d"][i % 3]} />
    ))}
    <path d="M32 40c-5-4-8-6-8-10 0-4 6-5 8-1 2-4 8-3 8 1 0 4-3 6-8 10Z" fill="#c9503f" />
  </g>,
  // Festive table: a steaming dish
  <g key="2">
    <path d="M10 35h44q-2 15-15 16H25Q12 50 10 35Z" fill="#fff6e2" />
    <path d="M12 41q5 4 10 0t10 0 10 0 9 0" stroke="#d98f2b" />
    <path d="M14 35q3-10 11-8 5-7 12-1 10-3 13 9Z" fill="#f0b451" />
    <circle cx="25" cy="31" r="2.6" fill="#d9695c" />
    <circle cx="39" cy="31" r="2.600" fill="#9fae62" />
    <path d="M24 20q-4-4 0-8t0-7M33 18q-4-4 0-8t0-7M42 20q-4-4 0-8t0-7" stroke="#d98f2b" />
    <path d="M24 51h16l3 5H21Z" fill="#f6dfb4" />
  </g>,
  // Music: a komuz
  <g key="3">
    <g transform="rotate(38 32 32)">
      <path d="M30 4h4l1 27h-6Z" fill="#c98f4a" />
      <path d="M28.500 28q-9 6-9 16 0 13 12.500 14 12.500-1 12.500-14 0-10-9-16Z" fill="#eebd6b" />
      <path d="M30.800 7v44M33.200 7v44" strokeWidth=".8" />
      <path d="M27 51h10M27 8h-4M37 8h4M27 12h-4M37 12h4" />
      <circle cx="32" cy="42" r="3" fill="#fff1d8" />
    </g>
    <path d="M12 24v-11l8-2v10" />
    <circle cx="10" cy="24" r="2.400" fill="#d9695c" />
    <circle cx="18" cy="21.500" r="2.400" fill="#d9695c" />
  </g>,
  // Cake
  <g key="4">
    <path d="M12 38h40v13H12ZM18 25h28v13H18ZM24 14h16v11H24Z" fill="#fff6e6" />
    <path d="M12 41q5 5 10 0t10 0 10 0 10 0M18 28q3.500 4 7 0t7 0 7 0 7 0" stroke="#e59a8d" />
    <path d="M32 13c-3-2-5-4-5-6 0-3 4-3 5-1 1-2 5-2 5 1 0 2-2 4-5 6Z" fill="#cf4d45" />
    <circle cx="20" cy="36" r="3" fill="#f3a6a0" />
    <circle cx="43" cy="24" r="3" fill="#f7c95c" />
    <path d="M9 52h46" strokeWidth="2" />
  </g>,
];
export function Medallion({ kind }: { kind: number }) {
  return (
    <svg className="medallion" viewBox="0 0 64 64" aria-hidden>
      <circle cx="32" cy="32" r="31" fill="#fbe3bd" stroke="#c79a56" />
      <g
        fill="none"
        stroke="#8c5a32"
        strokeWidth="1.200"
        strokeLinejoin="round"
        strokeLinecap="round"
        transform="translate(5 4) scale(.84)"
      >
        {drawings[kind % drawings.length]}
      </g>
    </svg>
  );
}
