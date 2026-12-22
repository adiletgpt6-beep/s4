import { useEffect, useRef, useState } from "react";
import { lean, net, phone, sharpness } from "../lib/device";
import { tall } from "./screen";

export const clamp = (v: number) => Math.max(0, Math.min(1, v));
export const span = (v: number, a: number, b: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  fade: number;
  hue: string;
  phase: number;
};
export function fit(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  const d = sharpness(),
    w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) {
    canvas.width = Math.round(w * d);
    canvas.height = Math.round(h * d);
  }
  ctx.setTransform(d, 0, 0, d, 0, 0);
  return [w, h];
}
const glints = new Map<string, HTMLCanvasElement>();
// Pre-drawn glowing dot: far cheaper than a canvas shadow for every spark.
export function glint(color: string) {
  let c = glints.get(color);
  if (!c) {
    c = document.createElement("canvas");
    c.width = c.height = 32;
    const x = c.getContext("2d")!,
      g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, "#fffdf0");
    g.addColorStop(0.18, color);
    g.addColorStop(1, color + "00");
    x.fillStyle = g;
    x.fillRect(0, 0, 32, 32);
    glints.set(color, c);
  }
  return c;
}

// Centre of the wax seal, as in the CSS of the seal button.
export const sealY = (w: number, h: number) => h / 2 + Math.max(w * 0.135, h * 0.076);

// Night, then a golden spark flies in and touches the seal: the embossed flowers
// catch fire from it and the day comes up.
const HIT = 1.15;
// The envelope is alive: light glides over the embossed paper, flowers drift in, gold dust floats.
export function Overture({ leaving }: { leaving: boolean }) {
  const root = useRef<HTMLDivElement>(null),
    burst = useRef<() => void>(() => {}),
    [lit, wakeUp] = useState(false);
  useEffect(() => {
    if (calm()) return;
    const box = root.current!,
      lamp = box.querySelector<HTMLElement>(".lamp")!,
      canvas = box.querySelector("canvas")!,
      ctx = canvas.getContext("2d")!;
    let raf = 0,
      last = performance.now(),
      open = false,
      born = 0,
      tapped = 0,
      touch = 0,
      px = 0.5,
      py = 0.3,
      lx = 0.1,
      ly = 0.05;
    const hues = ["#f0b74e", "#ffd98a", "#e79c4a"];
    const mote = (): Spark => ({
      x: Math.random(),
      y: Math.random() * 1.1,
      vx: (Math.random() - 0.5) * 0.0004,
      vy: -0.0002 - Math.random() * 0.0007,
      r: 2 + Math.random() ** 3 * 8,
      life: 1,
      fade: 0,
      hue: hues[Math.floor(Math.random() * 3)],
      phase: Math.random() * 6,
    });
    const glow = new Image(),
      wave = document.createElement("canvas"),
      wc = wave.getContext("2d")!;
    // Never keep the guest in the dark for a slow picture.
    const light = () => {
      if (born) return;
      born = performance.now();
      wakeUp(true);
      wake();
    };
    glow.src = lean() ? "/lean/seal-glow.webp" : "/seal-glow.webp";
    glow.decode().then(light, light);
    const late = setTimeout(light, net() === 1 ? 400 : 1500);
    /** Flowers shining in a ring that spreads from the seal. */
    function shine(w: number, h: number, edge: number, alpha: number, x: number, y: number, hole: number) {
      if (alpha <= 0.01 || !glow.naturalWidth) return;
      // A soft glow looks the same drawn small.
      const part = phone() === 3 ? 1 : 0.5;
      const W = Math.round(w * part),
        H = Math.round(h * part);
      if (wave.width !== W || wave.height !== H) {
        wave.width = W;
        wave.height = H;
      }
      wc.globalCompositeOperation = "copy";
      const g = wc.createRadialGradient(x * part, y * part, 0, x * part, y * part, Math.max(1, edge * part));
      g.addColorStop(0, `rgba(0,0,0,${1 - hole})`);
      g.addColorStop(0.62, `rgba(0,0,0,${1 - hole * 0.5})`);
      g.addColorStop(0.8, "#000");
      g.addColorStop(1, "transparent");
      wc.fillStyle = g;
      wc.fillRect(0, 0, W, H);
      wc.globalCompositeOperation = "source-in";
      // The same crop as the cover picture.
      const k = Math.max(W / glow.naturalWidth, H / glow.naturalHeight),
        gw = glow.naturalWidth * k,
        gh = glow.naturalHeight * k;
      wc.drawImage(glow, (W - gw) / 2, (H - gh) / 2, gw, gh);
      ctx.globalAlpha = alpha;
      ctx.drawImage(wave, 0, 0, w, h);
      ctx.globalAlpha = 1;
    }
    /** Flight of the spark: a wide curve that winds into the seal. */
    const flight = (u: number, w: number, h: number) => {
      const e = 1 - (1 - u) ** 2.2,
        a = -0.9 + e * 7.4,
        r = (1 - e) * w * 0.95;
      return [w / 2 + Math.cos(a) * r, sealY(w, h) + Math.sin(a) * r * 1.15];
    };
    let shed = 0;
    let dust = Array.from({ length: [18, 32, 46][phone() - 1] }, mote);
    burst.current = () => {
      open = true;
      tapped = performance.now();
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      for (let i = 0; i < [45, 90, 130][phone() - 1]; i++) {
        const a = Math.random() * 6.283,
          v = 0.002 + Math.random() * 0.016;
        dust.push({
          ...mote(),
          x: 0.5 + Math.cos(a) * 0.17,
          y: 0.5 + ((0.135 + Math.sin(a) * 0.17) * w) / h,
          vx: Math.cos(a) * v,
          vy: (Math.sin(a) * v * w) / h,
          fade: 0.008 + Math.random() * 0.012,
        });
      }
      for (const m of dust) m.fade ||= 0.012;
    };
    function draw(now: number) {
      raf = 0;
      if (document.hidden) return;
      const dt = Math.min(48, now - last) / 16.7,
        t = now * 0.001;
      last = now;
      const [w, h] = fit(canvas, ctx);
      const free = clamp((now - touch) / 1500);
      const gx = px * (1 - free) + (0.5 + 0.48 * Math.sin(t * 0.55)) * free,
        gy = py * (1 - free) + (0.42 + 0.34 * Math.sin(t * 0.37 + 1)) * free;
      lx += (gx - lx) * 0.05 * dt;
      ly += (gy - ly) * 0.05 * dt;
      lamp.style.transform = `translate(${(lx - 0.5) * w}px,${(ly - 0.5) * h}px)`;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "source-over";
      dust = dust.filter((m) => m.life > 0);
      const cx = w / 2,
        cy = sealY(w, h),
        far = Math.hypot(w, h),
        age = born ? (now - born) / 1000 : 0;
      if (tapped) {
        const s = (now - tapped) / 1000;
        shine(w, h, 40 + far * 1.15 * (1 - (1 - clamp(s / 0.9)) ** 2), 1 - span(s, 0.7, 1.4), cx, cy, 0.1);
      } else if (age > HIT) {
        const s = age - HIT;
        shine(w, h, far * 1.1 * (1 - (1 - clamp(s / 1.5)) ** 2), 1 - span(s, 1.2, 2.5), cx, cy, 0.25);
        // Afterwards the flowers glow under the wandering light.
        if (phone() > 1) shine(w, h, w * 0.62, 0.55 * span(s, 1.8, 3), lx * w, ly * h, 0);
      }
      if (!tapped && age > 0 && age < HIT + 0.7) {
        const u = clamp(age / HIT),
          [x, y] = flight(u, w, h);
        ctx.globalCompositeOperation = "lighter";
        if (u < 1) {
          for (let i = 26; i > 0; i--) {
            const back = u - i * 0.011;
            if (back < 0) continue;
            const [bx, by] = flight(back, w, h),
              r = 11 * (1 - i / 27);
            ctx.globalAlpha = 0.5 * (1 - i / 27);
            ctx.drawImage(glint("#ffc25e"), bx - r, by - r, r * 2, r * 2);
          }
          for (shed += dt; shed > 0.35; shed -= 0.35)
            dust.push({
              ...mote(),
              x: x / w + (Math.random() - 0.5) * 0.02,
              y: y / h + (Math.random() - 0.5) * 0.01,
              vy: 0.0003 + Math.random() * 0.0012,
              r: 2 + Math.random() * 4,
              fade: 0.014 + Math.random() * 0.014,
            });
        }
        // The spark, and the flash as it touches the wax.
        const flash = u < 1 ? 0.12 : 0.12 + 0.6 * span(age, HIT, HIT + 0.22),
          r = w * flash;
        ctx.globalAlpha = u < 1 ? 1 : 0.9 * (1 - span(age, HIT + 0.1, HIT + 0.7));
        ctx.drawImage(glint("#ffd27a"), x - r, y - r, r * 2, r * 2);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
      }
      for (const m of dust) {
        m.x += (m.vx + Math.sin(t + m.phase) * 0.0002) * dt;
        m.y += m.vy * dt;
        m.life -= m.fade * dt;
        if (open) {
          m.vx *= 0.972;
          m.vy *= 0.972;
        } else if (m.y < -0.03) {
          m.y = 1.03;
          m.x = Math.random();
        }
        // Dust shines where the light passes.
        const near = Math.exp(-((m.x - lx) ** 2 + (m.y - ly) ** 2) * 9);
        ctx.globalAlpha = clamp(
          m.life * (0.35 + 0.65 * near) * (0.6 + 0.4 * Math.sin(t * 2.4 + m.phase)),
        );
        const r = m.r * (open ? 1.5 : 1);
        ctx.drawImage(glint(m.hue), m.x * w - r, m.y * h - r, r * 2, r * 2);
      }
      if (dust.length || !born || (tapped && now - tapped < 1300)) raf = requestAnimationFrame(draw);
    }
    const move = (e: PointerEvent) => {
      const r = box.getBoundingClientRect();
      px = (e.clientX - r.left) / r.width;
      py = (e.clientY - r.top) / r.height;
      touch = performance.now();
    };
    const wake = () => {
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(draw);
    };
    wake();
    window.addEventListener("pointermove", move);
    document.addEventListener("visibilitychange", wake);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(late);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("visibilitychange", wake);
    };
  }, []);
  useEffect(() => {
    if (leaving) burst.current();
  }, [leaving]);
  return (
    <div className={["overture", lit && "lit", leaving && "leaving"].filter(Boolean).join(" ")} ref={root} aria-hidden>
      <div className="lamp" />
      <div className="gloom" />
      <canvas />
      {["one", "two", "three", "four"].map((name) => (
        <div key={name} className={"bloom " + name}>
          <i className="sprite vine" />
        </div>
      ))}
      <div className="visitor">
        <i className="sprite butterfly" />
      </div>
      <i className="ripple" />
      <i className="ripple" />
    </div>
  );
}

// Behind the couple the sun sets under the guest's finger, fireworks rise,
// and the camera flies past them into the night.
export function Terrace({
  children,
  light,
}: {
  children: React.ReactNode;
  light: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (calm()) return;
    const stage = ref.current!,
      track = stage.parentElement!,
      canvas = stage.querySelector("canvas")!,
      ctx = canvas.getContext("2d")!;
    const pick = (s: string) => stage.querySelector<HTMLElement>(s)!;
    const hills = pick(".hills"),
      front = pick(".front"),
      left = pick(".near.left"),
      right = pick(".near.right"),
      words = pick(".words"),
      cue = pick(".onward");
    track.classList.add("live");
    let raf = 0,
      last = 0,
      next = 0,
      night = 0,
      shown = true,
      sparks: Spark[] = [];
    const colors = ["#ffcf6b", "#ff8f8a", "#c9b2ff", "#fff1c9", "#ff9ed0"];
    function pose() {
      const vh = tall(),
        u = -track.getBoundingClientRect().top / vh;
      shown = u < 1.5;
      night = span(u, 0.15, 0.7);
      const fly = clamp((u - 0.35) / 0.95),
        rush = fly * fly,
        gone = span(u, 0.96, 1.28),
        away = span(u, 0.06, 0.42);
      // Weak phones darken in a few steps: every new filter redraws four large pictures.
      const shadow = light ? Math.round(night * 6) / 6 : night;
      const shade = `brightness(${1 - shadow * 0.52}) saturate(${1 - shadow * 0.18}) hue-rotate(${-shadow * 14}deg)`;
      hills.style.transform = `scale(${1 + 0.05 * u + 0.4 * rush})`;
      front.style.transform = `translateY(${rush * 6}%) scale(${1 + 0.09 * u + 1.7 * rush})`;
      left.style.transform = `translate(${-u * 9 - rush * 90}%,${u * 5 + rush * 34}%) scale(${1 + 0.16 * u + 0.8 * rush})`;
      right.style.transform = `translate(${u * 9 + rush * 90}%,${u * 5 + rush * 34}%) scale(${1 + 0.16 * u + 0.8 * rush})`;
      for (const el of [hills, front, left, right]) {
        el.style.filter = shadow > 0.01 ? shade : "";
        el.style.opacity = String(1 - gone);
      }
      words.style.transform = `translateY(${-away * 26}%) scale(${1 + away * 0.12})`;
      words.style.opacity = String(1 - away);
      cue.style.opacity = String(1 - span(u, 0, 0.15));
      cue.style.pointerEvents = u > 0.1 ? "none" : "";
      canvas.style.opacity = String(1 - gone);
      if (night > 0.45 && !light && u < 1.26) wake();
    }
    function launch(w: number, h: number) {
      const x = w * (0.16 + Math.random() * 0.68),
        y = h * (0.13 + Math.random() * 0.26),
        hue = colors[Math.floor(Math.random() * colors.length)],
        heart = Math.random() < 0.34,
        n = heart ? 54 : 62,
        size = w * (0.0042 + Math.random() * 0.0022);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283,
          v = heart ? 1 : 0.35 + 0.65 * Math.sqrt(Math.random());
        const s = Math.sin(a);
        sparks.push({
          x,
          y,
          vx: (heart ? s * s * s : Math.cos(a) * v) * size * 1.5,
          vy:
            (heart
              ? -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16
              : s * v) *
            size *
            1.5,
          r: 2.6 + Math.random() * 2.6,
          life: 1,
          fade: 0.009 + Math.random() * 0.006,
          hue: heart ? "#ff8f8a" : i % 4 ? hue : "#fff1c9",
          phase: Math.random() * 6,
        });
      }
    }
    function draw(now: number) {
      raf = 0;
      if (document.hidden) return;
      const dt = Math.min(48, now - last) / 16.7;
      last = now;
      const [w, h] = fit(canvas, ctx);
      const active = night > 0.45 && shown;
      if (active && now > next) {
        launch(w, h);
        next = now + 420 + Math.random() * 620;
      }
      // Fading the previous frame leaves glowing trails.
      ctx.globalCompositeOperation = "destination-out";
      ctx.globalAlpha = Math.min(1, 0.15 * dt);
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      sparks = sparks.filter((p) => p.life > 0);
      for (const p of sparks) {
        const drag = 0.968 ** dt;
        p.vx *= drag;
        p.vy = p.vy * drag + 0.014 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= p.fade * dt;
        ctx.globalAlpha = clamp(
          p.life * (p.life < 0.4 ? 0.55 + 0.45 * Math.sin(now * 0.03 + p.phase) : 1),
        );
        ctx.drawImage(glint(p.hue), p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      }
      if (active || sparks.length) wake();
      else {
        ctx.globalCompositeOperation = "source-over";
        ctx.clearRect(0, 0, w, h);
      }
    }
    function wake() {
      if (raf) return;
      raf = requestAnimationFrame(draw);
    }
    let queued = 0;
    const queue = () => {
      queued ||= requestAnimationFrame(() => {
        queued = 0;
        pose();
      });
    };
    pose();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    document.addEventListener("visibilitychange", queue);
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(queued);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      document.removeEventListener("visibilitychange", queue);
    };
  }, [light]);
  return (
    <div className="terrace" ref={ref}>
      <canvas aria-hidden />
      <div className="picture-box" aria-hidden>
        <div className="layer hills" />
        <div className="layer front" />
      </div>
      <div className="near left" aria-hidden>
        <i />
      </div>
      <div className="near right" aria-hidden>
        <i className="sprite vine" />
      </div>
      {children}
    </div>
  );
}
