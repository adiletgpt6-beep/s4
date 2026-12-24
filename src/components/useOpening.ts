import { useEffect, type RefObject } from "react";
/** The moment at which the opening film gives way to the first scene. */
export const START = 4.55;
export function useOpening(ref: RefObject<HTMLVideoElement | null>, playing: boolean, finish: () => void) {
  useEffect(() => {
    if (!playing) return;
    const el = ref.current!;
    let raf = 0;
    const check = () => {
      if (el.currentTime >= START) {
        el.pause();
        finish();
      } else raf = requestAnimationFrame(check);
    };
    check();
    return () => cancelAnimationFrame(raf);
  }, [playing, ref, finish]);
}
