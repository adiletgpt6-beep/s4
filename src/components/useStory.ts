import { useEffect, type RefObject } from "react";
import { filmLevel } from "../lib/device";
import { story } from "../lib/supplies";
import { follow, next } from "./frame";
import { tall } from "./screen";
import { filmAt, filmLight, filmZoom, storyTime } from "./taleTime";
// The file of the story holds the first 7 of these 9.1 seconds: no scene goes further.
const STORY = 9.1;
// One player is mounted from the seal through the end of the invitation: phones unlock it
// with the first tap. The opening and the story are two films in it.
export function useStory(ref: RefObject<HTMLVideoElement | null>) {
  useEffect(() => {
    const el = ref.current!;
    el.pause();
    const still = el.parentElement!,
      tale = document.querySelector<HTMLElement>(".tale")!,
      footer = document.querySelector("footer")!;
    let target = 0,
      // The story is in the player and its first picture can be seen.
      told = false;
    const stop = new AbortController(),
      { signal } = stop;
    const seek = () => {
      if (!told || el.seeking || el.error) return;
      if (Math.abs(el.currentTime - target) > 0.018) el.currentTime = target;
    };
    // Behind the golden light and the first scene nobody sees the films change places.
    void Promise.all([story.coming, new Promise((next) => setTimeout(next, 2400))]).then(([film]) => {
      if (signal.aborted) return;
      const direct = `/film/story-${filmLevel()}.mp4`,
        begin = () => {
          told = true;
          el.style.visibility = "visible";
          next(render);
        };
      const change = (src: string) => {
        told = false;
        el.style.visibility = "hidden";
        el.preload = "auto";
        el.src = src;
        el.load();
        // iPhones may keep a film dark until it has moved once. Nobody sees this moment.
        el.play()
          .then(() => {
            if (signal.aborted) return;
            el.pause();
            next(render);
          })
          .catch(() => {});
      };
      el.addEventListener("loadeddata", begin, { signal });
      el.addEventListener(
        "error",
        () => {
          if (el.src.startsWith("blob:")) change(direct);
          else el.style.visibility = "hidden";
        },
        { signal },
      );
      change(film);
    });
    function render() {
      const high = tall(),
        range = document.documentElement.scrollHeight - high,
        // The film rests while the painted sky covers it and resumes for the finale.
        midnight = footer.getBoundingClientRect().top + scrollY - high,
        top = tale.getBoundingClientRect().top,
        u = storyTime(top, tale.offsetHeight, high),
        late = scrollY >= midnight;
      // The guest is almost there: the film cannot wait for its turn any longer.
      if (top < high * 1.5) story.now().catch(() => {});
      // The finale rests on the couple holding hands inside the heart.
      target = STORY * (late ? 0.7 + 0.06 * Math.min(1, (scrollY - midnight) / Math.max(1, range - midnight)) : filmAt(u));
      // Sparks take over from the film for the title, the book and the lake.
      // Once the sunset covers it, the film waits unseen until its own chapter.
      const lit = tale.classList.contains("lit") && scrollY > high * 0.5,
        light = lit ? filmLight(u) : 1;
      return () => {
        el.style.opacity = String(light);
        // The still under the film must not shine through the drawings.
        still.style.setProperty("--film", String(told ? 0 : light));
        el.style.scale = String(lit && !late ? filmZoom(u) : 1);
        seek();
      };
    }
    el.addEventListener("seeked", seek, { signal });
    const leave = follow(render);
    return () => {
      stop.abort();
      leave();
    };
  }, [ref]);
}
