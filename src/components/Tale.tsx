import { useEffect, useRef } from "react";

const clamp = (v: number) => Math.max(0, Math.min(1, v));

// Five chapters over the glowing film: scrolling moves the drawing and writes the words.
export default function Tale({
  heading,
  chapters,
}: {
  heading: string;
  chapters: [string, string, string][];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const count = chapters.length;
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const track = ref.current!;
    track.classList.add("live");
    const pages = [...track.querySelectorAll<HTMLElement>(".page")],
      beads = [...track.querySelectorAll<HTMLElement>(".beads i")];
    let raf = 0;
    const pose = () => {
      raf = 0;
      const box = track.getBoundingClientRect(),
        u = (-box.top / Math.max(1, box.height - innerHeight)) * count;
      if (u < -2 || u > count + 2) return;
      pages.forEach((page, i) => {
        const come = i ? clamp((u - i) / 0.16) : clamp((u + 0.55) / 0.35),
          go = i === count - 1 ? 0 : clamp((u - i - 0.86) / 0.14),
          show = come * (1 - go);
        page.style.opacity = String(show);
        page.style.visibility = show ? "visible" : "hidden";
        page.style.transform = `translateY(${(1 - come) * 34 - go * 30}px)`;
        // Words light up one after another and are all readable by mid-chapter.
        const lit = i ? (u - i - 0.06) / 0.42 : (u + 0.35) / 0.6,
          words = page.querySelectorAll<HTMLElement>("p span");
        words.forEach((word, n) => {
          const k = lit * (words.length + 4) - n;
          word.style.opacity = String(0.14 + 0.86 * clamp(k / 4));
        });
        beads[i].classList.toggle("lit", u > i - 0.02);
      });
    };
    const queue = () => {
      raf ||= requestAnimationFrame(pose);
    };
    pose();
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("scroll", queue);
      removeEventListener("resize", queue);
    };
  }, [count, chapters]);
  return (
    <div className="tale" ref={ref} style={{ "--count": count } as React.CSSProperties}>
      <div className="tale-stage">
        <small>{heading}</small>
        <div className="pages">
          {chapters.map(([year, title, text], i) => (
            <div className="page" key={i}>
              <b>{year}</b>
              <h3>{title}</h3>
              <p>
                {text.split(" ").map((word, n) => (
                  <span key={n}>{word} </span>
                ))}
              </p>
            </div>
          ))}
        </div>
        <div className="beads" aria-hidden>
          {chapters.map((_, i) => (
            <i key={i} />
          ))}
        </div>
      </div>
    </div>
  );
}
