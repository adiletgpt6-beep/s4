"use client";
/**
 * A choice of quality, only for the owner of the invitation (src/app/master-…/page.tsx). Guests get
 * everything chosen automatically, and their page does not contain a single letter of this.
 * The choice stands in the address (?phone=1&net=3), so nothing is remembered anywhere.
 */
import { useEffect, useState } from "react";
import { net, phone } from "../lib/device";

const LEVELS = ["Авто", "Слабый", "Средний", "Хороший"],
  CHOICES = [
    ["phone", "Телефон"],
    ["net", "Интернет"],
  ] as const;

function choose(name: string, level: number) {
  const url = new URL(location.href);
  url.searchParams.delete("quality");
  if (level) url.searchParams.set(name, String(level));
  else url.searchParams.delete(name);
  // The invitation starts anew, exactly as such a guest would get it.
  scrollTo(0, 0);
  if (url.href === location.href) location.reload();
  else location.replace(url);
}

const number = (value: number) => value.toLocaleString("ru", { maximumFractionDigits: 1 });
function smooth(frames: number) {
  if (!frames) return "измеряется";
  const word = { one: "кадр", few: "кадра" }[new Intl.PluralRules("ru").select(frames) as string] ?? "кадров";
  return `${frames > 50 ? "отлично" : frames > 27 ? "нормально" : "тяжело"} (${frames} ${word} в секунду)`;
}
function scenes() {
  const sheet = document.querySelector(".sheet")!;
  if (!document.querySelector(".sheet:not(.behind) main")) return "появятся после конверта";
  if (sheet.matches(".flying")) return "3D-кольца и 3D-долина";
  if (sheet.matches(".light")) return "лёгкие, без 3D";
  return document.querySelector(".jewel.live") ? "3D-кольца и рисованный сад" : "рисованный сад";
}
function facts(frames: number) {
  const { asked, speed } = window.s4!,
    mbit = speed(),
    bytes = (performance.getEntriesByType("resource") as PerformanceResourceTiming[]).reduce((sum, file) => sum + file.transferSize, 0),
    level = (value: number, name: "phone" | "net") => LEVELS[value].toLowerCase() + (asked(name) ? ", выбрали вы" : ", определён сам");
  return [
    ["Телефон", level(phone(), "phone")],
    ["Интернет", level(net(), "net") + (mbit ? ` (${number(mbit)} Мбит/с)` : "")],
    ["Загружено", number(bytes / 1e6) + " МБ"],
    ["Плавность", smooth(frames)],
    ["Сцены", scenes()],
  ];
}

export default function Choice() {
  const [open, turn] = useState(false),
    [own, mark] = useState(false),
    [told, tell] = useState<string[][]>([]);
  useEffect(() => mark(CHOICES.some(([name]) => window.s4!.asked(name))), []);
  useEffect(() => {
    if (!open) return;
    let raf = 0,
      count = 0,
      since = performance.now();
    tell(facts(0));
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      count++;
      if (now - since < 1000) return;
      tell(facts(Math.round((count * 1000) / (now - since))));
      count = 0;
      since = now;
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [open]);
  return (
    // Touching it does not stop the film.
    <aside className="choice-of-quality" data-movie-key>
      <style>{LOOK}</style>
      <button type="button" className={own ? "tab own" : "tab"} aria-expanded={open} onClick={() => turn(!open)}>
        Качество
      </button>
      {open && (
        <div className="panel">
          {CHOICES.map(([name, title]) => (
            <fieldset key={name}>
              <legend>{title}</legend>
              {LEVELS.map((level, i) => (
                <button key={level} type="button" aria-pressed={window.s4!.asked(name) === i} onClick={() => choose(name, i)}>
                  {level}
                </button>
              ))}
            </fieldset>
          ))}
          <dl>
            {told.map(([name, value]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <p>Это видно только по вашей личной ссылке. У гостей всё выбирается само.</p>
        </div>
      )}
    </aside>
  );
}

const LOOK = `
.choice-of-quality{position:fixed;z-index:5;top:50%;left:max(0px,calc(50% - 260px));transform:translateY(-50%);display:flex;align-items:center;font:500 13px/1.35 Manrope,sans-serif;color:#533723;pointer-events:none}
.choice-of-quality>*{pointer-events:auto}
.choice-of-quality .tab{order:1;writing-mode:vertical-rl;rotate:180deg;padding:16px 6px;border-radius:12px 0 0 12px;background:#fff9ebed;box-shadow:0 3px 12px #40200040;font-size:12px;letter-spacing:.06em}
.choice-of-quality .own{background:#683b29f2;color:#fff6d9}
.choice-of-quality .panel{box-sizing:border-box;width:min(292px,calc(100vw - 40px));max-height:calc(100vh - 24px);overflow:auto;padding:16px 14px 14px;border-radius:0 18px 18px 0;background:#fffaf0;box-shadow:0 10px 34px #2a120059}
.choice-of-quality fieldset{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin:0 0 12px;padding:0;border:0}
.choice-of-quality legend{padding:0 0 6px;font-weight:700}
.choice-of-quality fieldset button{min-height:44px;border-radius:12px;background:#f3e6cf;font-size:12px}
.choice-of-quality fieldset button[aria-pressed=true]{background:#683b29;color:#fff6d9}
.choice-of-quality dl{margin:0;padding:10px 0;border:solid #b5854e4d;border-width:1px 0}
.choice-of-quality dl div{display:flex;gap:10px;padding:3px 0}
.choice-of-quality dt{flex:0 0 78px;opacity:.72}
.choice-of-quality dd{margin:0}
.choice-of-quality p{margin:10px 0 0;max-width:none;font:inherit;font-size:12px;text-align:left;opacity:.8}
`;
