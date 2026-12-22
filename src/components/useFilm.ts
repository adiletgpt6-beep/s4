import { useEffect, type RefObject } from "react";
import { tall } from "./screen";
import { filmAt, filmLight, filmZoom, storyTime } from "./taleTime";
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
        document.documentElement.scrollHeight - tall(),
      );
      // The film rests while the painted sky covers it and resumes for the finale.
      const top = (selector: string) =>
        document.querySelector(selector)!.getBoundingClientRect().top + scrollY;
      const midnight = top("footer") - tall(),
        story = document.querySelector<HTMLElement>(".tale")!,
        u = storyTime(top(".tale") - scrollY, story.offsetHeight, tall());
      const progress =
        scrollY < midnight
          ? filmAt(u)
          : // The finale rests on the couple holding hands inside the heart.
            0.7 +
            0.06 * Math.min(1, (scrollY - midnight) / Math.max(1, range - midnight));
      // Sparks take over from the film for the title, the book and the lake.
      // Once the sunset covers it, the film waits unseen until its own chapter.
      const lit = story.classList.contains("lit") && scrollY > tall() * 0.5;
      el.style.opacity = String(lit ? filmLight(u) : 1);
      // The still under the film must not shine through the drawings.
      el.parentElement!.style.backgroundImage =
        lit && el.style.visibility !== "hidden" ? "none" : "";
      el.style.scale = String(lit && scrollY < midnight ? filmZoom(u) : 1);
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
