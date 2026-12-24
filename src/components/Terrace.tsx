import { useEffect, useRef } from "react";
import { calm, clamp, fit, glint, span, type Spark } from "./brush";
import { tall } from "./screen";

// Behind the couple the sun sets under the guest's finger, fireworks rise,
// and the camera flies past them into the night.
export default function Terrace({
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
      cue.style.visibility = u > 0.14 ? "hidden" : "";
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
