import { wedding, type Lang } from "../config";

/**
 * The script font (Great Vibes) has no Kyrgyz and Kazakh letters. A word with one of them would be
 * glued together from two fonts, so such a text is written in the serif font as a whole.
 */
export const special = (text: string) => /[әғқңөұүһ]/i.test(text);

/** The names of the couple in the letters of this language. */
export const couple = (lang: Lang) => (["uz", "tr", "en"].includes(lang) ? wedding.latin : wedding.names);

/** The font for names that are drawn as a picture. */
export const hand = (text: string) =>
  special(text) ? '"Cormorant Infant", Georgia, serif' : '"Great Vibes", "Cormorant Infant", cursive';
