import { useEffect, useRef, useState } from "react";
import { languages, type Lang } from "../config";

// Language menu: unfolds like a small paper fan, one line after another.
export default function Tongue({
  lang,
  order,
  onPick,
}: {
  lang: Lang;
  order: Lang[];
  onPick: (l: Lang) => void;
}) {
  const [open, set] = useState(false),
    root = useRef<HTMLDivElement>(null),
    button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    root.current!.querySelector<HTMLElement>("[aria-checked=true]")?.focus({ preventScroll: true });
    const away = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) set(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        set(false);
        button.current?.focus();
      }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      e.preventDefault();
      const items = [...root.current!.querySelectorAll<HTMLElement>("[role=menuitemradio]")],
        step = e.key === "ArrowDown" ? 1 : -1,
        at = items.indexOf(document.activeElement as HTMLElement);
      items[(at + step + items.length) % items.length].focus();
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  return (
    <div className={open ? "tongue open" : "tongue"} ref={root}>
      <button
        ref={button}
        className="tongue-button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={"Language: " + languages[lang]}
        onClick={() => set(!open)}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
          <circle cx="12" cy="12" r="8.6" />
          <path d="M3.6 12h16.8M12 3.4c5 5 5 12.2 0 17.2M12 3.4c-5 5-5 12.2 0 17.2" />
        </svg>
        <span key={lang} suppressHydrationWarning>
          {lang.toUpperCase()}
        </span>
        <svg className="tick" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
          <path d="M2 4l4 4 4-4" />
        </svg>
      </button>
      <div className="tongue-menu" role="menu" inert={!open}>
        {order.map((code, i) => (
          <button
            key={code}
            role="menuitemradio"
            aria-checked={code === lang}
            lang={code}
            style={{ "--i": i } as React.CSSProperties}
            onClick={() => {
              set(false);
              button.current?.focus({ preventScroll: true });
              if (code !== lang) onPick(code);
            }}
          >
            <i>{code}</i>
            {languages[code]}
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M12 20S3.5 14.6 3.5 8.9A4.6 4.6 0 0 1 12 6.4a4.6 4.6 0 0 1 8.5 2.5C20.5 14.6 12 20 12 20Z" />
            </svg>
          </button>
        ))}
      </div>
    </div>
  );
}

// The same guiding hand as on S1 and S2: waves, then presses the seal.
export function Hand() {
  return (
    <span className="hand" aria-hidden>
      <svg viewBox="0 12 132 64" fill="none">
        <defs>
          <linearGradient id="hand-paper" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fffdf6" />
            <stop offset="1" stopColor="#f3dfc3" />
          </linearGradient>
        </defs>
        <g fill="url(#hand-paper)" stroke="#7b4a24" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
          <path d="M104 32C96 26 86 25 76 28L14 28C6 28 6 40 14 40L58 40C54 44 54 50 59 52C54 55 55 61 61 62C57 65 59 71 65 71L84 71C94 71 100 69 104 66Z" />
          <path d="M59 52H76M61 62H78M58 40H74" fill="none" strokeWidth="1.6" opacity=".6" />
          <path d="M78 28C80 18 92 14 99 20C102 23 100 28 96 29" />
        </g>
        <path d="M104 30h14a4 4 0 0 1 4 4v34a4 4 0 0 1-4 4h-14z" fill="#f2d28d" stroke="#94642f" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M111 33v36" stroke="#94642f" strokeWidth="1.6" strokeDasharray="2.5 3.5" strokeLinecap="round" />
      </svg>
    </span>
  );
}
