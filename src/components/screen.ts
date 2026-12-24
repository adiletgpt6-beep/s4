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

/** Keeps the --svh unit used by all styles, and the guest's place when the phone is turned. */
export function keepScreen() {
  const root = document.documentElement,
    ruler = document.createElement("div");
  ruler.style.cssText =
    "position:fixed;top:0;width:0;height:100svh;visibility:hidden;pointer-events:none";
  document.body.append(ruler);
  let wide = 0,
    high = 0,
    // The scene at the upper edge of the screen and how much of it has gone by.
    place: [Element, number] | undefined;
  const remember = () => {
    // The phone is being turned: the page is still where it was, the scenes are not.
    if (innerWidth !== wide) return;
    for (const el of document.querySelectorAll("main > section, footer")) {
      const box = el.getBoundingClientRect();
      if (box.bottom < 1 || !box.height) continue;
      place = [el, -box.top / box.height];
      return;
    }
  };
  const measure = () => {
    const now = ruler.getBoundingClientRect().height;
    if (!now) return;
    if (innerWidth === wide && (now < high * 0.78 || typing())) return;
    if (innerWidth === wide && Math.abs(now - high) < 1) return;
    wide = innerWidth;
    high = now;
    root.style.setProperty("--svh", now / 100 + "px");
    if (!place?.[0].isConnected) return;
    const box = place[0].getBoundingClientRect();
    window.scrollTo({ top: scrollY + box.top + place[1] * box.height, behavior: "instant" });
  };
  measure();
  window.addEventListener("resize", measure);
  window.addEventListener("scroll", remember, { passive: true });
  return () => {
    window.removeEventListener("resize", measure);
    window.removeEventListener("scroll", remember);
    ruler.remove();
    root.style.removeProperty("--svh");
  };
}
