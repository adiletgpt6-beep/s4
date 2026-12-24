import { useEffect } from "react";
import { rings } from "../lib/supplies";
import { follow } from "./frame";

/** Brings the 3D rings to their place between the first scene and the story. */
export default function Keepsakes() {
  useEffect(() => {
    if (!window.IntersectionObserver || !window.WebGL2RenderingContext) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const section = document.querySelector<HTMLElement>(".jewel")!,
      after = section.nextElementSibling!,
      halt = new AbortController();
    let show: () => () => void,
      take = () => {},
      hurry = () => {};
    // Whoever is almost there does not wait for the turn of the rings.
    const near = new Promise<void>((come) => (hurry = come));
    const look = () => {
      // At the top of the page their place is 1.7 screens away.
      if (after.getBoundingClientRect().top > innerHeight * 1.6) return;
      hurry();
      rings.now().catch(() => {});
    };
    // They take their place while it is still below the screen. Later they would push the page
    // away from under the guest: then they wait until the guest comes back from below.
    const enter = () => {
      if (after.getBoundingClientRect().top < innerHeight) return;
      return () => {
        leave();
        take = show();
      };
    };
    let leave = follow(look);
    // They are made once the first scene has opened, so its light never stumbles.
    const opened = new Promise((go) => setTimeout(go, 2200));
    void Promise.all([rings.coming, Promise.race([near, opened])])
      .then(async ([{ forge, mount }]) => {
        const made = await forge(halt.signal);
        if (!made) return;
        take = made.away;
        show = () => mount(section, made);
        leave();
        leave = follow(enter);
      })
      .catch(() => {});
    return () => {
      halt.abort();
      leave();
      take();
    };
  }, []);
  return null;
}
