import type { Lang } from "../config";
import { localizeGuestName } from "./guest-i18n";

const FAMILY = /(үй-бүлө|үйбүлө|семь[яиюе]|отбасы|oila|aile|family)/i;

/** The name from a personal link; anything that isn't a name counts as none. */
export function cleanGuest(raw: string) {
  if (raw.length > 120 || /[<>{}[\]/\\@#$%^*=|~_;:?"0-9]/.test(raw)) return "";
  const name = raw
    .normalize("NFC")
    .replace(/[^\p{L}\p{M}\s\-‐‑'’‘ʻʼ`.,&+]/gu, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s\-'’‘ʻʼ`.,&+]+|[\s\-,&+]+$/g, "");
  return /\p{L}/u.test(name) ? name : "";
}

/**
 * How the invitation addresses the guest in this language. Links from the client
 * admin carry ready greetings; otherwise the name itself is put into one.
 */
export function address(raw: string, lang: Lang, ready?: string) {
  const name = cleanGuest(raw);
  if (!name) return ready ? { text: ready, one: false } : null;
  const guest = localizeGuestName(name.replace(/\s*[&+]\s*/g, " & "), lang),
    who = guest.name;
  const text =
    ready ??
    {
      ky: `Урматтуу ${who}!`,
      ru: /^семья\s/i.test(who)
        ? `Дорогая ${who.replace(/^С/, "с")}!`
        : `Здравствуйте, ${who}!`,
      kk: `Құрметті ${who}!`,
      uz: `Hurmatli ${who}!`,
      tr: `Sevgili ${who}!`,
      en: `Dear ${who}!`,
    }[lang];
  return { text, one: !guest.plural && !FAMILY.test(name) };
}
