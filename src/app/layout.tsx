import "@fontsource/great-vibes/400.css";
import "@fontsource/cormorant-infant/500.css";
import "@fontsource/manrope/500.css";
import "./style.css";
import "./garden.css";
import "./cinema.css";
import "./world.css";
import "./opening.css";
export const metadata = {
  title: "Азамат & Айдана · 18.09.2027",
  robots: { index: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ky">
      <body>{children}</body>
    </html>
  );
}
