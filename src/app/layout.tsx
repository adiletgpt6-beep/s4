import type { Metadata, Viewport } from "next";
import { EARLY } from "../lib/device";
import { share, shareLang } from "../lib/share";
import "@fontsource/great-vibes/400.css";
import "@fontsource/cormorant-infant/500.css";
import "@fontsource/manrope/500.css";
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
export const viewport: Viewport = { themeColor: "#eee0c9" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={shareLang} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: EARLY }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
