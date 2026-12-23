import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { dictionary } from "../text";
import { BAR } from "./Music";
import { direct, OPENING, type Film, type Show } from "./director";
import { gild } from "./title";

type Words = ReturnType<typeof dictionary>;
const still = "(prefers-reduced-motion: reduce)";
/** Guests who asked their phone for less motion get no film. */
const useMotion = () =>
  useSyncExternalStore(
    (change) => {
      const query = matchMedia(still);
      query.addEventListener?.("change", change);
      return () => query.removeEventListener?.("change", change);
    },
    () => !matchMedia(still).matches,
    () => false,
  );
// The names are finished one bar before the lids open.
const TITLE = { from: 0.35 * BAR, done: (OPENING - 1) * BAR };

/** "Watch as a film": state for the page, and the film itself. */
export function useMovie(open: boolean) {
  const motion = useMotion(),
    [show, set] = useState<Show>(""),
    curtain = useRef<HTMLDivElement>(null),
    film = useRef<Film | null>(null);
  useEffect(() => () => film.current?.stop(), []);
  const start = useCallback(() => {
    film.current?.stop();
    const stage = curtain.current!,
      line = stage.querySelector<HTMLElement>(".reel i")!,
      terrace = document.querySelector<HTMLElement>(".terrace")!;
    let title: ReturnType<typeof gild> | undefined,
      frames = 0;
    line.style.transform = "scaleX(0)";
    film.current = direct({
      dark(bar) {
        // The page has just jumped to its top: its words need a moment to get to their places.
        if (++frames < 4) return;
        title ??= gild(stage, terrace.querySelector<HTMLElement>(".words")!, TITLE);
        title.draw(bar * BAR);
      },
      rewind() {
        // The camera rises over the hills and flowers come in from the sides once more.
        for (const animation of terrace.getAnimations?.({ subtree: true }) ?? [])
          if (/^(crane|glideIn)$/.test((animation as CSSAnimation).animationName)) {
            animation.currentTime = 0;
            animation.play();
          }
        const began = performance.now();
        const scatter = (now: number) => {
          const out = Math.max(0, now - began) / 1000;
          if (out > 1.3 || !stage.isConnected) return title?.clear();
          title?.draw(OPENING * BAR + out, out);
          requestAnimationFrame(scatter);
        };
        requestAnimationFrame(scatter);
      },
      done(part) {
        line.style.transform = `scaleX(${part.toFixed(4)})`;
      },
      state: set,
    });
  }, []);
  const toggle = useCallback(() => {
    if (film.current && show === "play") film.current.pause();
    else film.current?.resume();
  }, [show]);
  return { show, start, toggle, curtain, ready: open && motion };
}
type Movie = ReturnType<typeof useMovie>;

const icons = {
  play: <path d="M8.5 5.2v13.6L19.500 12Z" fill="currentColor" stroke="none" />,
  pause: <path d="M9 6v12M15 6v12" strokeWidth="2.4" strokeLinecap="round" />,
  again: (
    <path
      d="M18.500 8.500A7.500 7.500 0 1 0 19.500 13M19 4v4.800h-4.800"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
};
const Icon = ({ name }: { name: keyof typeof icons }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden>
    {icons[name]}
  </svg>
);

/** The large button with a sign of its own: play, play on or play again. */
export function Reel({
  sign = "play",
  className = "",
  children,
  onClick,
}: {
  sign?: "play" | "again";
  className?: string;
  children: string;
  onClick: () => void;
}) {
  return (
    <button type="button" className={"play " + className} onClick={onClick} data-movie-key>
      <i>
        <Icon name={sign} />
      </i>
      <span>{children}</span>
    </button>
  );
}

/** Pause and play on, next to the music. */
export function Remote({ movie: { show, toggle }, words: d }: { movie: Movie; words: Words }) {
  if (show !== "play" && show !== "pause" && show !== "away") return null;
  const on = show === "play";
  return (
    <button
      type="button"
      className="circle remote"
      data-movie-key
      aria-label={on ? d.pause : d.goOn}
      onClick={toggle}
    >
      <Icon name={on ? "pause" : "play"} />
    </button>
  );
}

/** Black bars, the golden title, the line that shows how much is left, and the button after a stop. */
export function Curtain({ movie: { show, toggle, curtain }, words: d }: { movie: Movie; words: Words }) {
  return (
    <>
      <div className="curtain" ref={curtain} aria-hidden>
        <i className="lid" />
        <i className="lid" />
        <div className="title" />
        <canvas />
        <div className="reel">
          <i />
        </div>
      </div>
      {show === "pause" && (
        <Reel className="more" onClick={toggle}>
          {d.goOn}
        </Reel>
      )}
    </>
  );
}
