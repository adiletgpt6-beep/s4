/**
 * Puts the printed pages into the order in which a guest needs them. Runs after `next build`; on
 * Vercel, where the pages are handed over earlier, adapter.mjs calls it at the right moment.
 *
 * Next lets the browser fetch the whole program together with the first picture. On a slow network
 * they share the line, and the envelope would stay dark for many seconds. So the program is taken
 * out of the browser's hands: src/lib/early.ts, which now stands first in the page, calls for it
 * when its turn has come. The styles travel inside the page, which saves one more trip.
 *
 * Whatever is not found where it is expected leaves the page exactly as Next has printed it.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const next = ".next/";
const TYPE = "s4/program";
// Works even if everything else fails: the program is called after some seconds in any case.
const launch = `window.s4Program=function(){for(const a of document.querySelectorAll('script[type="${TYPE}"]')){const s=document.createElement("script");s.src=a.dataset.src;if(a.id)s.id=a.id;s.async=true;a.replaceWith(s)}}`,
  rescue = `window.s4?setTimeout(s4Program,12000):s4Program()`;

function sorted(page) {
  const take = (what) => {
    const found = page.match(what);
    if (!found) throw new Error("not found: " + what);
    page = page.replace(what, () => "");
    return found;
  };
  const [early] = take(/<script id="early">[^]*?<\/script>/),
    [sheet, href] = take(/<link rel="stylesheet" href="(\/_next\/[^"]+\.css[^"]*)" data-precedence="next"\/>/),
    css = readFileSync(next + href.slice("/_next/".length).split("?")[0], "utf8");
  if (/<link rel="stylesheet"/.test(page)) throw new Error("more than one stylesheet");
  if (css.includes("</style")) throw new Error("the styles cannot stand inside the page");
  page = page.replace(/<link rel="preload" as="script"[^>]*\/>/g, "");
  let parts = 0;
  page = page.replace(/<script src="(\/_next\/[^"]+)"((?: id="[^"]*")?) async=""><\/script>/g, (_, src, id) => {
    parts++;
    return `<script type="${TYPE}" data-src="${src}"${id}></script>`;
  });
  if (parts < 3) throw new Error("the program has only " + parts + " parts");
  if (/<script src="[^"]*"(?! noModule)/.test(page)) throw new Error("unknown scripts");
  // React looks for the link when it takes over; switched off, it is not fetched.
  const first = `<script>${launch}</script>${early}<style>${css}</style>${sheet.replace("/>", ' disabled=""/>')}`;
  const [head] = page.match(/<head>(?:<meta (?:charSet|name="viewport")[^>]*\/>)*/) ?? [];
  if (!head || !page.includes("</body>")) throw new Error("unknown page");
  return page.replace(head, () => head + first).replace("</body>", () => `<script>${rescue}</script></body>`);
}

/** One page, printed into this file. */
export function order(address, file) {
  try {
    writeFileSync(file, sorted(readFileSync(file, "utf8")));
    console.log("order: " + address);
  } catch (error) {
    console.warn(`order: ${address} stays as Next printed it, ${error.message}`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const app = next + "server/app/",
    // On Vercel nothing is left here: the pages are on their way already.
    names = existsSync(app) ? readdirSync(app, { recursive: true, encoding: "utf8" }) : [];
  for (const name of names)
    if (name.endsWith(".html") && !name.split("/").pop().startsWith("_"))
      order("/" + name.replace(/(^|\/)index\.html$|\.html$/, ""), app + name);
}
