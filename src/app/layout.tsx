import type { Metadata, Viewport } from "next";
import { languages, type Lang } from "../config";
import { early } from "../lib/early";
import fonts from "../lib/fonts.json";
import { couple, special } from "../lib/letters";
import { share, shareLang } from "../lib/share";
import { dictionary } from "../text";
import "@fontsource/great-vibes/400.css";
import "@fontsource/cormorant-infant/500.css";
import "@fontsource/manrope/500.css";
import "./fonts.css";
import "./pictures.css";
import "./style.css";
import "./garden.css";
import "./cinema.css";
import "./world.css";
import "./opening.css";
import "./movie.css";
import "./valley.css";

const site = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const metadata: Metadata = {
  metadataBase: new URL(site ? `https://${site}` : "http://localhost:3000"),
  title: share.heading,
  description: share.description,
  robots: { index: false },
  openGraph: {
    type: "website",
    title: share.heading,
    description: share.description,
    images: [{ url: "/share.jpg", width: 1200, height: 630, type: "image/jpeg" }],
  },
  twitter: { card: "summary_large_image" },
};

// The words of the cover in every language and the letters they need, for the first moments.
const words: Record<string, string[]> = {},
  letters: Record<string, string[][]> = {};
for (const lang of Object.keys(languages) as Lang[]) {
  const names = couple(lang).join(" & "),
    { title } = dictionary(lang),
    files = (family: string, text: string) =>
      fonts.filter((font) => font.family === family && [...text].some((c) => font.letters.includes(c)));
  words[lang] = [title, names];
  letters[lang] = [files(special(names) ? "serif" : "script", names), files("sans", title + lang.toUpperCase())].map(
    (list) => list.map((font) => font.file),
  );
}
const EARLY = `(${early})(${[letters, words].map((x) => JSON.stringify(x).replace(/</g, "\\u003c"))})`;

export const viewport: Viewport = { themeColor: "#eee0c9" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={shareLang} suppressHydrationWarning>
      <head>
        <script id="early" dangerouslySetInnerHTML={{ __html: EARLY }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
