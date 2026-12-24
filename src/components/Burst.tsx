import { useEffect, useRef, type RefObject } from "react";
import { phone } from "../lib/device";
import { calm, clamp, fit, glint, sealY, span } from "./brush";
import { drop, next } from "./frame";
import { START } from "./useOpening";

// Seconds of the film at which light first shows under the flap and it flies open.
const CRACK = 2.05,
  FLY = 2.95;
const tints = [
  ["#fff4e2", "#f6b9a2", "#d9796a"],
  ["#fffdf2", "#fbe6c4", "#eab98a"],
  ["#ffe1dc", "#ee8f8a", "#b94a55"],
];

/** Rose petals drawn once: sharp for the distance, soft for right before the eyes. */
function petal([light, middle, deep]: string[], soft: boolean) {
  const c = document.createElement("canvas");
  c.width = c.height = 96;
  const x = c.getContext("2d")!;
  const shape = () => {
    x.beginPath();
    // Broad and uneven, with a slightly wavy rim, like a real rose petal.
    x.moveTo(44, 85);
    x.bezierCurveTo(20, 76, 5, 50, 13, 30);
    x.bezierCurveTo(18, 16, 32, 13, 43, 15);
    x.bezierCurveTo(54, 11, 72, 11, 81, 24);
    x.bezierCurveTo(92, 43, 76, 74, 54, 85);
    x.quadraticCurveTo(49, 88, 44, 85);
  };
  const g = x.createLinearGradient(30, 10, 56, 90);
  g.addColorStop(0, light);
  g.addColorStop(0.55, middle);
  g.addColorStop(1, deep);
  x.fillStyle = g;
  if (soft) {
    // Layers instead of a canvas blur, which Safari doesn't have.
    x.globalAlpha = 0.17;
    for (let i = 0; i < 9; i++) {
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.translate(48, 48);
      x.scale(0.6 + i * 0.055, 0.6 + i * 0.055);
      x.translate(-48, -48);
      shape();
      x.fill();
    }
  } else {
    shape();
    x.fill();
    // A cupped middle and a light curled rim.
    x.save();
    x.clip();
    const cup = x.createRadialGradient(46, 58, 4, 46, 54, 40);
    cup.addColorStop(0, deep + "90");
    cup.addColorStop(1, deep + "00");
    x.fillStyle = cup;
    x.fillRect(0, 0, 96, 96);
    x.strokeStyle = light + "c0";
    x.lineWidth = 6;
    x.beginPath();
    x.moveTo(11, 34);
    x.bezierCurveTo(18, 14, 32, 13, 43, 15);
    x.bezierCurveTo(54, 11, 72, 11, 82, 26);
    x.stroke();
    x.restore();
  }
  return c;
}
function rays() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const x = c.getContext("2d")!,
    g = x.createRadialGradient(256, 256, 0, 256, 256, 256);
  g.addColorStop(0, "#fff2c4");
  g.addColorStop(0.25, "#ffd27aa0");
  g.addColorStop(1, "#ffb84a00");
  x.fillStyle = g;
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * 6.283 + Math.sin(i * 7) * 0.2,
      half = 0.05 + 0.07 * Math.abs(Math.sin(i * 3.7));
    x.beginPath();
    x.moveTo(256, 256);
    x.arc(256, 256, 256, a - half, a + half);
    x.fill();
  }
  return c;
}
type Bit = {
  gold: boolean;
  at: number;
  /** seconds from the envelope to the eyes */
  trip: number;
  dx: number;
  dy: number;
  size: number;
  look: number;
  turn: number;
  spin: number;
  flip: number;
};
type Leaf = { x: number; y: number; v: number; size: number; look: number; phase: number };

/**
 * What the envelope was holding: light, petals and gold fly out at the guest while
 * the film opens it, then settle over the couple. Hides the cut between the two.
 */
export default function Burst({
  video,
  stage,
}: {
  video: RefObject<HTMLVideoElement | null>;
  stage: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    inside = useRef(0);
  useEffect(() => {
    if (stage === "details") inside.current = performance.now();
  }, [stage]);
  const on = stage === "film" || stage === "details";
  useEffect(() => {
    if (!on || calm()) return;
    const canvas = ref.current!,
      ctx = canvas.getContext("2d")!,
      sharp = tints.map((t) => petal(t, false)),
      soft = tints.map((t) => petal(t, true)),
      sun = rays();
    let last = performance.now(),
      clock = 0,
      trickle = 0,
      held = 0,
      blown = false,
      bits: Bit[] = [],
      leaves: Leaf[] = [];
    const throwOut = (n: number, gold: boolean, wait: number, slow: number) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.283,
          reach = 0.25 + Math.random() * 0.95;
        bits.push({
          gold,
          at: clock + Math.random() * wait,
          trip: slow * (0.75 + Math.random() * 0.7),
          dx: Math.cos(a) * reach,
          dy: Math.sin(a) * reach * 1.5 - 0.15,
          size: gold ? 0.012 + Math.random() * 0.03 : 0.05 + Math.random() * 0.06,
          look: Math.floor(Math.random() * 3),
          turn: Math.random() * 6.283,
          spin: (Math.random() - 0.5) * 7,
          flip: 2 + Math.random() * 5,
        });
      }
    };
    function draw(now: number) {
      if (document.hidden) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      clock += dt;
      const [w, h] = fit(canvas, ctx),
        film = inside.current ? 99 : (video.current?.currentTime ?? 0),
        after = inside.current ? (now - inside.current) / 1000 : 0;
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2,
        cy = sealY(w, h);
      // Gold light covers the film's own cut to the boy; .gleam goes on from here.
      const veil = inside.current ? 0 : span(film, FLY + 0.1, FLY + 0.6);
      if (veil) {
        const g = ctx.createRadialGradient(cx, h * 0.56, 0, cx, h * 0.56, Math.hypot(w / 2, h * 0.56));
        g.addColorStop(0, "#fffbe4");
        g.addColorStop(0.45, "#ffdf9a");
        g.addColorStop(1, "#c99a45");
        ctx.globalAlpha = veil;
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.globalAlpha = 1;
      }
      if (!blown && film > CRACK)
        for (trickle += dt * 26; trickle > 1; trickle--) throwOut(1, true, 0, 1.5);
      if (!blown && film > FLY) {
        blown = true;
        const part = [0.4, 0.75, 1][phone() - 1];
        throwOut(48 * part, false, 1.3, 1.5);
        throwOut(80 * part, true, 1.1, 1.3);
        leaves = Array.from({ length: Math.round(20 * part) }, () => ({
          x: Math.random(),
          y: -0.05 - Math.random() * 1.1,
          v: 0.13 + Math.random() * 0.12,
          size: 0.028 + Math.random() * 0.035,
          look: Math.floor(Math.random() * 3),
          phase: Math.random() * 6.283,
        }));
      }
      // The film is over and the first scene is not there yet: the rays calm down.
      if (film > START - 0.05) held += dt;
      const beam =
        0.55 * (inside.current ? 1 - clamp(after / 1.1) : clamp((film - CRACK) / 1.4)) * (1 - 0.7 * span(held, 0.2, 1.4));
      if (beam > 0.01) {
        ctx.globalCompositeOperation = "lighter";
        const r = h * (0.35 + 0.55 * clamp((film - CRACK) / 1.6));
        for (const way of phone() === 1 ? [0.22] : [0.22, -0.15]) {
          ctx.save();
          ctx.globalAlpha = beam * 0.6;
          ctx.translate(cx, cy);
          ctx.rotate(clock * way + way * 9);
          ctx.drawImage(sun, -r, -r, r * 2, r * 2);
          ctx.restore();
        }
        ctx.globalCompositeOperation = "source-over";
      }
      bits = bits.filter((b) => clock - b.at < b.trip);
      for (const b of bits) {
        const t = clock - b.at;
        if (t < 0) continue;
        const u = t / b.trip,
          // Closer means both larger and further from the middle.
          near = u * u * 0.62 + u * 0.38,
          x = cx + b.dx * near * w,
          y = cy + (b.dy * near + 0.25 * u * u) * w,
          s = b.size * w * (0.25 + near * (b.gold ? 1.2 : 2.7));
        ctx.globalAlpha = clamp(u * 7) * clamp((1 - u) * 4);
        if (b.gold) {
          ctx.drawImage(glint("#ffcf73"), x - s, y - s, s * 2, s * 2);
          continue;
        }
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(b.turn + b.spin * t);
        ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(b.flip * t)));
        ctx.drawImage((near > 0.6 ? soft : sharp)[b.look], -s, -s, s * 2, s * 2);
        ctx.restore();
      }
      // Some of them keep falling softly over the couple. They stay with the first scene.
      if (after > 0.5) {
        const here = 1 - span(scrollY / h, 0.35, 0.8);
        leaves = here ? leaves.filter((l) => l.y < 1.06) : [];
        for (const l of leaves) {
          l.y += l.v * dt;
          const sway = Math.sin(clock * 1.5 + l.phase),
            s = l.size * w;
          if (l.y < -0.05) continue;
          ctx.save();
          ctx.globalAlpha = clamp((1.02 - l.y) * 5) * here;
          ctx.translate((l.x + sway * 0.05) * w, l.y * h);
          ctx.rotate(l.phase + sway * 0.9);
          ctx.scale(1, 0.4 + 0.6 * Math.abs(Math.cos(clock * 1.9 + l.phase)));
          ctx.drawImage(sharp[l.look], -s, -s, s * 2, s * 2);
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
      if (!blown || bits.length || leaves.length) next(draw);
      else {
        // An empty sheet over the whole screen is work for the phone, too.
        canvas.width = canvas.height = 1;
        canvas.style.display = "none";
      }
    }
    const wake = () => {
      last = performance.now();
      if (canvas.style.display !== "none") next(draw);
    };
    wake();
    document.addEventListener("visibilitychange", wake);
    return () => {
      drop(draw);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [on, video]);
  return on ? <canvas className="burst" ref={ref} aria-hidden /> : null;
}
