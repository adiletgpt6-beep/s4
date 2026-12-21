import { useEffect, type RefObject } from "react";
const START = 4.55;
// Keep one decoder mounted from the seal through the end of the invitation.
export function useFilm(
  ref: RefObject<HTMLVideoElement | null>,
  stage: string,
  finish: () => void,
) {
  useEffect(() => {
    const el = ref.current!;
    let raf = 0;
    if (stage === "film") {
      const check = () => {
        if (el.currentTime >= START) {
          el.pause();
          finish();
        } else raf = requestAnimationFrame(check);
      };
      check();
      return () => cancelAnimationFrame(raf);
    }
    if (stage !== "details") return;
    el.pause();
    let target = START;
    const seek = () => {
      if (!Number.isFinite(el.duration) || el.seeking || el.error) return;
      if (Math.abs(el.currentTime - target) > 0.018) el.currentTime = target;
    };
    function render() {
      raf = 0;
      const range = Math.max(
        1,
        document.documentElement.scrollHeight - innerHeight,
      );
      const progress = Math.min(1, Math.max(0, window.scrollY / range));
      if (!Number.isFinite(el.duration)) return;
      target = START + (el.duration - 0.025 - START) * progress;
      seek();
    }
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(render);
    };
    const resize = new ResizeObserver(queue);
    resize.observe(document.body);
    el.addEventListener("loadedmetadata", queue);
    el.addEventListener("seeked", seek);
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    queue();
    return () => {
      resize.disconnect();
      cancelAnimationFrame(raf);
      el.removeEventListener("loadedmetadata", queue);
      el.removeEventListener("seeked", seek);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, [stage, ref, finish]);
}
