import { useEffect } from "react";
import { rings } from "../lib/supplies";
export default function Keepsakes() {
  useEffect(() => {
    if (!window.IntersectionObserver || !window.WebGL2RenderingContext) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const section = document.querySelector<HTMLElement>(".jewel")!;
    let dispose: (() => void) | undefined,
      cancelled = false;
    // Whoever is almost there does not wait for the turn of the rings.
    const near = new Promise<void>((come) => {
      const observer = new IntersectionObserver(
        (entries) => {
          if (!cancelled && !entries.some((e) => e.isIntersecting)) return;
          observer.disconnect();
          rings.now().catch(() => {});
          come();
        },
        { rootMargin: "70% 0px" },
      );
      observer.observe(section);
    });
    // They are set up once the first scene has opened, so its light never stumbles.
    const opened = new Promise((next) => setTimeout(next, 3000));
    void Promise.all([rings.coming, Promise.race([near, opened])]).then(([{ mount }]) => {
      if (!cancelled) dispose = mount(section);
    });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, []);
  return null;
}
