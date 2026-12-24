import { useEffect, useRef, useState } from "react";
import { phone } from "../lib/device";
import { calm, clamp, fit, glint, sealY, span, type Spark } from "./brush";
import { embers } from "./embers";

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
    const cover = new Image(),
      wave = document.createElement("canvas"),
      wc = wave.getContext("2d")!;
    let glow: HTMLCanvasElement | undefined;
    const light = () => {
      if (born) return;
      born = performance.now();
      wakeUp(true);
      wake();
    };
    if (document.documentElement.dataset.dawn !== undefined) {
      // A slow network: the day has already come without the spark.
      born = performance.now() - 9000;
      wakeUp(true);
    }
    cover.src = window.s4!.cover;
    cover
      .decode()
      .then(() => embers(cover, phone() === 3 ? 360 : 180))
      .then((lines) => (glow = lines))
      .catch(() => {})
      .then(light);
    // Never keep the guest in the dark for a slow picture.
    const late = setTimeout(light, 1500);
    /** Flowers shining in a ring that spreads from the seal. */
    function shine(w: number, h: number, edge: number, alpha: number, x: number, y: number, hole: number) {
      if (alpha <= 0.01 || !glow) return;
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
      const k = Math.max(W / glow.width, H / glow.height),
        gw = glow.width * k,
        gh = glow.height * k;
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
