import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { share } from "../../lib/share";

// Drawn once during the build with the names and date from src/config.ts.
export const dynamic = "force-static";

const file = (...path: string[]) => readFile(join(process.cwd(), ...path));
const subsets = ["latin", "latin-ext", "cyrillic", "cyrillic-ext"];
const font = (name: string, weight: 400 | 500) =>
  Promise.all(
    subsets.map(async (part) => ({
      name: `${name}-${part}`,
      weight,
      data: await file("node_modules/@fontsource", name, "files", `${name}-${part}-${weight}-normal.woff`),
    })),
  );
const family = (name: string) => subsets.map((part) => `${name}-${part}`).join(", ");

export async function GET() {
  const [art, script, serif] = await Promise.all([
    file("src/art/share.jpg"),
    font("great-vibes", 400),
    font("cormorant-infant", 500),
  ]);
  const longest = Math.max(...share.names.map((name) => name.length));
  const png = await new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", color: "#54321a" }}>
        <img src={`data:image/jpeg;base64,${art.toString("base64")}`} width={1200} height={630} style={{ position: "absolute" }} alt="" />
        <div
          style={{
            width: 597,
            height: 630,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: family("great-vibes"),
            fontSize: Math.min(124, 860 / longest),
            lineHeight: 1.12,
          }}
        >
          <div style={{ fontFamily: family("cormorant-infant"), fontSize: 30, marginBottom: 26 }}>{share.title}</div>
          <div>{share.names[0]}</div>
          <div style={{ fontSize: 60, color: "#b4703a" }}>&</div>
          <div>{share.names[1]}</div>
          <div style={{ fontFamily: family("cormorant-infant"), fontSize: 38, marginTop: 30 }}>{share.date}</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: [...script, ...serif] },
  ).arrayBuffer();
  // Messengers skip heavy pictures, so send a light JPEG instead of a PNG.
  const jpeg = await sharp(Buffer.from(png)).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(jpeg), { headers: { "Content-Type": "image/jpeg" } });
}
