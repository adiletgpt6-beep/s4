import { phone } from "../lib/device";
import { clamp, fit, glint, span } from "./Opening";

type Grain = {
  x: number;
  y: number;
  /** where it comes from, as seen from its place in the letter */
  dx: number;
  dy: number;
  at: number;
  way: number;
  r: number;
  hue: string;
  phase: number;
};

/**
 * The title of the film: golden dust gathers in the dark and writes the couple's names exactly
 * where they stand on the first page. When the lids open, gold turns into the ink of the page.
 */
export function gild(stage: HTMLElement, page: HTMLElement, { from, done }: { from: number; done: number }) {
  const canvas = stage.querySelector("canvas")!,
    ctx = canvas.getContext("2d")!,
    sheet = stage.querySelector<HTMLElement>(".title")!,
    base = stage.getBoundingClientRect(),
    sharp = 2,
    amount = [220, 420, 640][phone() - 1],
    hues = ["#ffd27a", "#ffe9b0", "#f0b74e"],
    lines: { el: HTMLElement; at: number; to: number }[] = [],
    grains: Grain[] = [];
  sheet.replaceChildren();
  // The same words with the same letters at the same places.
  const words = [...page.querySelectorAll<HTMLElement>(".guest, small, h1 > *, .date")],
    names = words.filter((el) => el.matches("h1 > span"));
  for (const el of words) {
    const box = el.getBoundingClientRect(),
      s = getComputedStyle(el),
      copy = document.createElement("b"),
      n = names.indexOf(el);
    copy.className = n < 0 ? (el.tagName === "EM" ? "and" : "line") : "name";
    copy.textContent = el.textContent;
    for (const key of ["fontFamily", "fontSize", "fontStyle", "fontWeight", "lineHeight", "letterSpacing", "textTransform", "padding"] as const)
      copy.style[key] = s[key];
    copy.style.setProperty("text-wrap", s.getPropertyValue("text-wrap"));
    copy.style.left = box.left - base.left + "px";
    copy.style.top = box.top - base.top + "px";
    copy.style.width = box.width + "px";
    sheet.append(copy);
    if (n < 0) continue;
    // One name after the other, like a hand that writes.
    const length = done - from,
      at = from + (n / names.length) * length * 0.92,
      to = at + length * (0.92 / names.length) + length * 0.08;
    lines.push({ el: copy, at, to });
    // Grains of dust are strewn over the ink of the letters.
    const ink = document.createElement("canvas"),
      x = ink.getContext("2d", { willReadFrequently: true })!,
      size = parseFloat(s.fontSize);
    ink.width = Math.ceil(box.width / sharp);
    ink.height = Math.ceil(box.height / sharp);
    x.scale(1 / sharp, 1 / sharp);
    x.font = `${s.fontStyle} ${s.fontWeight} ${size}px ${s.fontFamily}`;
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText(el.textContent ?? "", box.width / 2, box.height / 2 + size * 0.05);
    const data = x.getImageData(0, 0, ink.width, ink.height).data,
      dots: number[] = [];
    for (let i = 3; i < data.length; i += 4) if (data[i] > 90) dots.push((i - 3) / 4);
    if (!dots.length) continue;
    const place = dots.map((i) => i % ink.width),
      left = Math.min(...place),
      wide = Math.max(1, Math.max(...place) - left);
    for (let i = 0; i < amount / names.length; i++) {
      const dot = dots[Math.floor(Math.random() * dots.length)],
        px = dot % ink.width,
        turn = Math.random() * 6.283,
        reach = (0.18 + Math.random() * 0.6) * base.width;
      grains.push({
        x: box.left - base.left + px * sharp,
        y: box.top - base.top + Math.floor(dot / ink.width) * sharp,
        dx: Math.cos(turn) * reach,
        dy: Math.sin(turn) * reach * 1.2 + reach * 0.3,
        at: at + ((px - left) / wide) * (to - at),
        way: 0.55 + Math.random() * 0.75,
        r: 1.3 + Math.random() ** 3 * 3,
        hue: hues[i % 3],
        phase: Math.random() * 6.283,
      });
    }
  }
  /** `t`: seconds of the song's bars, `out`: seconds since the lids began to open. */
  function draw(t: number, out = 0) {
    const [w, h] = fit(canvas, ctx);
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";
    for (const { el, at, to } of lines) {
      const k = clamp((t - at) / (to - at));
      el.style.clipPath = `inset(-30% ${100 - k * 112}% -30% -8%)`;
    }
    sheet.style.setProperty("--lit", String(span(t, done - 0.1, done + 0.5)));
    // All at once the finished names flash up on the beat.
    sheet.style.setProperty("--flash", String(t < done ? 0 : Math.exp((done - t) * 2.6)));
    for (const g of grains) {
      const s = t - g.at + g.way;
      if (s <= 0) continue;
      const k = clamp(s / g.way),
        // Fast from afar, soft at the end, on a slight curve.
        far = (1 - k) ** 1.8,
        bend = Math.sin(k * Math.PI) * 16,
        rest = Math.max(0, s - g.way),
        wind = out * out * 90 + out * 26;
      const x = g.x + g.dx * far - (g.dy > 0 ? bend : -bend) + Math.cos(g.phase) * wind + Math.sin(t * 1.3 + g.phase) * 1.2,
        y = g.y + g.dy * far + Math.sin(g.phase) * wind - out * 34 + Math.cos(t * 1.1 + g.phase) * 1.2;
      // On the way it glows, on its letter it lights up once and then only twinkles.
      const twinkle = Math.sin(t * (1.6 + (g.phase % 1) * 2) + g.phase * 5) ** 12,
        shine = rest ? 0.75 * Math.exp(-rest * 4.5) + 0.5 * twinkle + out : 0.2 + 0.7 * k;
      ctx.globalAlpha = clamp(shine * (1 - out / 1.3));
      const r = g.r * (rest ? 0.9 + 0.6 * twinkle : 1.5);
      ctx.drawImage(glint(g.hue), x - r, y - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }
  return {
    draw,
    clear() {
      const [w, h] = fit(canvas, ctx);
      ctx.clearRect(0, 0, w, h);
      sheet.replaceChildren();
    },
  };
}
