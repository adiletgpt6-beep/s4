import { useEffect, useRef } from "react";
import { Car } from "./World";

// The road is traced in the same 400 × 600 coordinates as the painting.
const road =
  "M100 119 C133 139 208 107 282 130 C336 146 330 175 273 190 C210 207 85 199 81 253 C77 305 229 296 244 334 C257 370 169 374 126 440 C79 520 193 531 286 521";
export function Journey({ venue }: { venue: string }) {
  const scene = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const track = scene.current!,
      box = track.querySelector<HTMLElement>(".road")!,
      world = track.querySelector<HTMLElement>(".land")!,
      path = track.querySelector("path")!,
      car = track.querySelector("g")!;
    const length = path.getTotalLength(),
      reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const clamp = (v: number) => Math.max(0, Math.min(1, v));
    let raf = 0;
    function update() {
      raf = 0;
      const rect = track.getBoundingClientRect(),
        height = box.offsetHeight;
      if (rect.bottom < 0 || rect.top > innerHeight) return;
      const t = reduce.matches
        ? 1
        : clamp(
            (innerHeight * 0.5 - height * 0.5 - rect.top) /
              Math.max(1, rect.height - height),
          );
      const progress = clamp((t - 0.055) / 0.765);
      const s = length * progress,
        pt = path.getPointAtLength(s),
        prev = path.getPointAtLength(Math.max(0, s - 1)),
        next = path.getPointAtLength(s + 1);
      const dx = next.x - prev.x;
      const angle = Math.max(
        -26,
        Math.min(26, ((next.y - prev.y) * 43) / (dx || 1)),
      );
      path.style.strokeDashoffset = String(length - s);
      car.setAttribute(
        "transform",
        "translate(" +
          pt.x +
          " " +
          pt.y +
          ") rotate(" +
          angle +
          ") scale(" +
          (dx < 0 ? -1 : 1) +
          " 1)",
      );
      // The camera eases out of the house and holds the villa for the final stretch.
      const z = reduce.matches
        ? 1
        : 1.13 + 0.37 * (1 - clamp(t * 5)) + 0.24 * clamp((t - 0.67) * 6);
      const x = clamp(pt.x / 400),
        y = clamp(pt.y / 600);
      world.style.transform =
        "translate(" +
        (0.5 - x) * (z - 1) * 100 +
        "%," +
        (0.5 - y) * (z - 1) * 100 +
        "%) scale(" +
        z +
        ")";
      box.classList.toggle("arrived", progress >= 0.995);
    }
    function queue() {
      if (!raf) raf = requestAnimationFrame(update);
    }
    path.style.strokeDasharray = String(length);
    update();
    const observer = new ResizeObserver(queue);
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
    <div ref={scene} className="trip">
      <div className="road">
        <div className="land">
          <svg aria-hidden viewBox="0 0 400 600" className="journey">
            <path
              d={road}
              fill="none"
              stroke="#a85621"
              strokeWidth="2"
              opacity=".72"
            />
            <g transform="translate(100 119)">
              <foreignObject x="-34" y="-44" width="68" height="68">
                <Car />
              </foreignObject>
            </g>
          </svg>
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
      ctx.clearRect(0, 0, canvas.width, canvas.height);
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
