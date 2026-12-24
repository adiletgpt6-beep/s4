import { useEffect, useRef } from "react";
import { follow } from "./frame";
import { Car } from "./World";

// The road is traced in the same 400 × 600 coordinates as the painting.
const road =
  "M100 119 C133 139 208 107 282 130 C336 146 330 175 273 190 C210 207 85 199 81 253 C77 305 229 296 244 334 C257 370 169 374 126 440 C79 520 193 531 286 521";
/** The same road as points: x, y and the way to them. The browser's own count takes far too long. */
const points = (() => {
  const [x, y, ...bends] = road.match(/\d+/g)!.map(Number),
    line = [[x, y, 0]];
  for (let i = 0; i < bends.length; i += 6) {
    const [ax, ay] = line[line.length - 1],
      [bx, by, cx, cy, dx, dy] = bends.slice(i);
    for (let k = 1; k <= 40; k++) {
      const t = k / 40,
        r = 1 - t,
        [px, py, way] = line[line.length - 1],
        nx = r ** 3 * ax + 3 * r * r * t * bx + 3 * r * t * t * cx + t ** 3 * dx,
        ny = r ** 3 * ay + 3 * r * r * t * by + 3 * r * t * t * cy + t ** 3 * dy;
      line.push([nx, ny, way + Math.hypot(nx - px, ny - py)]);
    }
  }
  return line;
})();
const length = points[points.length - 1][2];
function along(way: number) {
  const i = Math.max(1, Math.min(points.length - 1, points.findIndex((p) => p[2] >= way))),
    [ax, ay, from] = points[i - 1],
    [bx, by, to] = points[i],
    k = (way - from) / (to - from);
  return { x: ax + (bx - ax) * k, y: ay + (by - ay) * k };
}
export function Journey({ venue }: { venue: string }) {
  const scene = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const track = scene.current!,
      box = track.querySelector<HTMLElement>(".road")!,
      world = track.querySelector<HTMLElement>(".land")!,
      path = track.querySelector("path")!,
      car = track.querySelector<HTMLElement>(".driver")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches,
      clamp = (v: number) => Math.max(0, Math.min(1, v));
    return follow(() => {
      const rect = track.getBoundingClientRect(),
        height = box.offsetHeight;
      if (rect.bottom < 0 || rect.top > innerHeight) return;
      const t = still
          ? 1
          : clamp((innerHeight * 0.5 - height * 0.5 - rect.top) / Math.max(1, rect.height - height)),
        progress = clamp((t - 0.055) / 0.765),
        { x, y } = along(length * progress),
        back = along(Math.max(0, length * progress - 1)),
        ahead = along(Math.min(length, length * progress + 1)),
        dx = ahead.x - back.x,
        angle = Math.max(-26, Math.min(26, ((ahead.y - back.y) * 43) / (dx || 1))),
        // The camera eases out of the house and holds the villa for the final stretch.
        z = still ? 1 : 1.13 + 0.37 * (1 - clamp(t * 5)) + 0.24 * clamp((t - 0.67) * 6);
      return () => {
        path.style.strokeDashoffset = String(1 - progress);
        // The car is 68 wide on a map of 400.
        car.style.transform = `translate(${x / 0.68}%,${y / 0.68}%) rotate(${angle}deg) scaleX(${dx < 0 ? -1 : 1})`;
        world.style.transform = `translate(${(0.5 - x / 400) * (z - 1) * 100}%,${(0.5 - y / 600) * (z - 1) * 100}%) scale(${z})`;
        box.classList.toggle("arrived", progress >= 0.995);
      };
    });
  }, []);
  return (
    <div ref={scene} className="trip">
      <div className="road">
        <div className="land">
          <svg aria-hidden viewBox="0 0 400 600" className="journey">
            <path d={road} pathLength="1" fill="none" stroke="#a85621" strokeWidth="2" opacity=".72" />
          </svg>
          <div className="driver">
            <Car />
          </div>
          <span className="destination">{venue}</span>
        </div>
      </div>
    </div>
  );
}
export function Garland() {
  return (
    <svg className="garland" viewBox="0 0 400 128" aria-hidden>
      {[0, 1].map((k) => (
        <g key={k} transform={k ? "translate(400 32) scale(-1 1)" : undefined}>
          <path
            d="M-10 6 Q200 136 410 25"
            stroke="#996133"
            fill="none"
            strokeWidth="1.3"
          />
          {Array.from({ length: 13 }, (_, i) => {
            const t = (i + 0.5) / 13,
              x = -10 + 420 * t,
              y = 6 * (1 - t) ** 2 + 272 * t * (1 - t) + 25 * t * t;
            return (
              <g key={i} transform={"translate(" + x + " " + y + ")"}>
                <path d="M0 0v7" stroke="#754129" strokeWidth="2" />
                <ellipse
                  cy="10"
                  rx="3.6"
                  ry="5"
                  fill="#fff8c7"
                  style={{ animationDelay: -0.41 * (i + k) + "s" }}
                />
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}

// Short bursts only. No canvas work when the scene is still.
export function Starlight({
  light,
  celebrate,
}: {
  light: boolean;
  celebrate: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext("2d");
    if (!ctx || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    function burst(x: number, y: number, heart: boolean) {
      if (!ctx) return;
      const bounds = canvas.getBoundingClientRect();
      canvas.width = bounds.width;
      canvas.height = bounds.height;
      canvas.style.visibility = "visible";
      const start = performance.now();
      const count = heart ? (light ? 32 : 76) : light ? 8 : 17;
      const scale = heart ? bounds.width / 52 : 2;
      const sparks = Array.from({ length: count }, (_, i) => {
        const a = (2 * Math.PI * i) / count;
        return {
          dx:
            scale *
            (heart
              ? 16 * Math.sin(a) ** 3
              : Math.sin(a) * (10 + Math.random() * 22)),
          dy:
            scale *
            (heart
              ? -13 * Math.cos(a) +
                5 * Math.cos(2 * a) +
                2 * Math.cos(3 * a) +
                Math.cos(4 * a)
              : Math.cos(a) * (10 + Math.random() * 22)),
          size: 1 + Math.random() * 3,
        };
      });
      cancelAnimationFrame(frame);
      function draw(now: number) {
        if (!ctx) return;
        const t = Math.min(1, (now - start) / (heart ? 1850 : 810)),
          p = 1 - (1 - t) ** 4;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.globalAlpha = 1 - t * t;
        ctx.fillStyle = "#fff3b2";
        ctx.shadowColor = "#ff9727";
        ctx.shadowBlur = light ? 0 : 6;
        for (const { dx, dy, size } of sparks) {
          const px = x + dx * p,
            py = y + dy * p + 22 * t * t,
            r = size * (1 - t * 0.6);
          ctx.beginPath();
          ctx.moveTo(px, py - r * 1.8);
          ctx.lineTo(px + r, py);
          ctx.lineTo(px, py + r * 1.8);
          ctx.lineTo(px - r, py);
          ctx.fill();
        }
        if (t < 1) frame = requestAnimationFrame(draw);
        else canvas.style.visibility = "";
      }
      frame = requestAnimationFrame(draw);
    }
    function tap(e: PointerEvent) {
      const b = canvas.getBoundingClientRect();
      if (
        e.clientX < b.left ||
        e.clientX > b.right ||
        e.target instanceof HTMLSelectElement
      )
        return;
      burst(e.clientX - b.left, e.clientY - b.top, false);
    }
    const timer = setTimeout(
      () =>
        burst(
          canvas.clientWidth / 2,
          canvas.clientHeight * (celebrate ? 0.42 : 0.56),
          true,
        ),
      celebrate ? 250 : 480,
    );
    window.addEventListener("pointerdown", tap, { passive: true });
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      window.removeEventListener("pointerdown", tap);
      canvas.style.visibility = "";
    };
  }, [light, celebrate]);
  return <canvas aria-hidden ref={ref} className="starlight" />;
}
export function Petals() {
  return (
    <div className="petals" aria-hidden>
      {Array.from({ length: 13 }, (_, i) => (
        <i
          key={i}
          style={{
            left: ((i * 37) % 100) + "%",
            animationDelay: -(i * 0.83) + "s",
            animationDuration: 8 + (i % 5) + "s",
          }}
        />
      ))}
    </div>
  );
}
