import { useEffect } from "react";
export default function Keepsakes() {
  useEffect(() => {
    if (!window.IntersectionObserver || !window.WebGL2RenderingContext) return;
    const section = document.querySelector<HTMLElement>(".jewel")!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let dispose: (() => void) | undefined,
      cancelled = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting) || reduce.matches) return;
        observer.disconnect();
        import("./atelier")
          .then(({ mount }) => {
            if (!cancelled) dispose = mount(section);
          })
          .catch(() => {});
      },
      { rootMargin: "85% 0px" },
    );
    observer.observe(document.querySelector(".hero")!);
    return () => {
      cancelled = true;
      observer.disconnect();
      dispose?.();
    };
  }, []);
  return null;
}
