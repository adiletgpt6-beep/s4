// Some phones shrink the page while the keyboard is open. Every scene is sized
// by the screen, so the whole invitation would shrink and the form would jump
// away from under the guest's fingers. The scenes therefore keep the height of
// the screen without the keyboard until the phone is really turned.
let width = 0,
  full = 0;
const typing = () =>
  !!document.activeElement?.matches("input:not([type=radio]), textarea");

/** The height of the window as if the keyboard were closed. */
export function tall() {
  if (innerWidth !== width) {
    width = innerWidth;
    full = innerHeight;
  }
  // Browser bars come and go within a quarter of the height; a keyboard takes more.
  if (innerHeight < full * 0.78) return full;
  full = Math.max(full, innerHeight);
  return innerHeight;
}

/** Keeps the --svh unit used by all styles. */
export function keepScreen() {
  const root = document.documentElement,
    ruler = document.createElement("div");
  ruler.style.cssText =
    "position:fixed;top:0;width:0;height:100svh;visibility:hidden;pointer-events:none";
  document.body.append(ruler);
  let wide = 0,
    high = 0;
  const measure = () => {
    const now = ruler.getBoundingClientRect().height;
    if (!now) return;
    if (innerWidth === wide && (now < high * 0.78 || typing())) return;
    if (innerWidth === wide && Math.abs(now - high) < 1) return;
    wide = innerWidth;
    high = now;
    root.style.setProperty("--svh", now / 100 + "px");
  };
  measure();
  window.addEventListener("resize", measure);
  return () => {
    window.removeEventListener("resize", measure);
    ruler.remove();
    root.style.removeProperty("--svh");
  };
}
