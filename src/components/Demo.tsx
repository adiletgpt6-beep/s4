import { useEffect, useState, useSyncExternalStore } from "react";
import type { Lang } from "../config";
import { INVITATION_SITE_ID, TEMPLATE_SOURCE } from "../config/invitation-site";
import type { dictionary } from "../text";

// The studio's WhatsApp and template catalogue, the same as on S1 and S2.
const WHATSAPP = "996998083828",
  CATALOG = "https://sakinah-day.vercel.app/";

/**
 * Only the original S4 template shows these buttons. A client's copy has its own
 * site ID and its own address, so there they never appear by themselves.
 */
export function isTemplateDemo(origin: string, siteId: string = INVITATION_SITE_ID) {
  return (
    siteId === TEMPLATE_SOURCE.siteId &&
    (origin === TEMPLATE_SOURCE.origin ||
      /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))
  );
}
const never = () => () => {};
export const useDemo = () =>
  useSyncExternalStore(
    never,
    () => isTemplateDemo(location.origin),
    () => false,
  );

export default function Demo({
  words: d,
  lang,
}: {
  words: ReturnType<typeof dictionary>;
  lang: Lang;
}) {
  const [away, setAway] = useState(false);
  // Step aside while the guest reads down, come back on scroll up.
  useEffect(() => {
    let from = window.scrollY;
    const scrolled = () => {
      const y = window.scrollY;
      if (y >= 40 && Math.abs(y - from) < 12) return;
      setAway(y >= 40 && y > from);
      from = y;
    };
    window.addEventListener("scroll", scrolled, { passive: true });
    return () => window.removeEventListener("scroll", scrolled);
  }, []);
  return (
    <nav className={away ? "demo away" : "demo"} aria-label="Sakinah">
      <a href={`${CATALOG}?lang=${lang}`}>
        <svg viewBox="0 0 24 24" width="15" aria-hidden>
          <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {d.templates}
      </a>
      <a
        href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`${d.wanted}\n${TEMPLATE_SOURCE.origin}`)}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        <svg viewBox="0 0 24 24" width="18" aria-hidden>
          <path
            fill="#25d366"
            d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.8 14.2c-.2.7-1.4 1.3-2 1.4-.5.1-1.2.1-1.9-.1a17 17 0 0 1-1.8-.7 13.6 13.6 0 0 1-5.2-4.6c-.4-.5-1.2-1.6-1.2-3s.8-2.2 1-2.5c.3-.3.6-.4.8-.4h.6c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .6l-.3.5-.4.5c-.2.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.2.5.1.7-.1l.9-1.1c.2-.3.4-.2.7-.1l2 1c.3.1.5.2.5.3.1.2.1.8-.1 1.5Z"
          />
        </svg>
        {d.order}
      </a>
    </nav>
  );
}
