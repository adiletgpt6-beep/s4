/**
 * Everything that is fetched after the opening. It stands in one line, in the order in which the
 * guest meets it: on a slow network one thing at a time, on a fast one all at once. Whatever the
 * guest comes close to does not wait for its turn.
 */
import { filmLevel, lean, net, phone } from "./device";

type Supply<T> = {
  /** Fetches it at once, if that has not happened yet. */
  now: () => Promise<T>;
  /** Fetches it at once and does not give up when the connection breaks. */
  sure: () => Promise<T>;
  /** Waits until it is there without asking for it. */
  coming: Promise<T>;
};
function supply<T>(get: () => Promise<T>): Supply<T> {
  let here: (thing: T) => void,
    got: Promise<T> | undefined;
  const coming = new Promise<T>((done) => (here = done));
  const now = () => {
    if (!got) {
      got = get();
      // After a failure the next one who needs it tries again.
      got.then(here, () => (got = undefined));
    }
    return got;
  };
  const sure = () => {
    now().catch(() => setTimeout(sure, 2000));
    return coming;
  };
  return { coming, now, sure };
}
async function bytes(url: string) {
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(url + ": " + answer.status);
  return answer.arrayBuffer();
}

/** Decided once, so that no picture is fetched in two sizes. */
export const choosePictures = () => (document.documentElement.dataset.pictures ??= lean() ? "lean" : "full");
const shown: HTMLImageElement[] = [];
/** Fetches pictures and keeps them ready to be drawn. */
const ready = (urls: string[]) =>
  Promise.all(
    urls.map((url) => {
      const img = new Image();
      shown.push(img);
      img.src = url;
      return img.decode().catch(() => {});
    }),
  );
/** The pictures which the styles give to a scene: exactly the files it will show. */
export const pictured = (scene: Element) =>
  ready([
    ...new Set(
      [scene, ...scene.querySelectorAll(".scape, .land, .sprite")].flatMap(
        (el) => getComputedStyle(el).backgroundImage.match(/url\("([^"]+)"\)/)?.[1] ?? [],
      ),
    ),
  ]);

/** Everything behind the seal: the program of all scenes. */
export const inside = supply(() => import("../components/Inside"));
export const terrace = supply(() => {
  const folder = choosePictures() === "lean" ? "/lean/" : "/";
  return ready([
    ...["eve-hills", "eve-front", "eve-left"].map((name) => `${folder}${name}.${window.s4!.kind}`),
    // The first moment of the story: it stands in until the film is there.
    "/film/story." + window.s4!.kind,
  ]);
});
/** The flowers around the first scene. A fast network has brought them already for the cover. */
const flowers = supply(() => window.s4!.flowers());
/** The song as a file. On a slow network it is taken at a third of the weight. */
export const song = supply(async () => {
  if (net() > 1) return bytes("/song.m4a");
  const opus = new Audio().canPlayType('audio/ogg; codecs="opus"');
  return bytes(opus ? "/lean/song.opus?1" : "/lean/song.m4a");
});
/** The program that draws the rings. */
export const rings = supply(() => import("../components/atelier"));
/** The film of the love story, kept in memory: it is turned back and forth by the guest's finger. */
export const story = supply(async () => {
  const film = await bytes(`/film/story-${filmLevel()}.mp4`);
  return URL.createObjectURL(new Blob([film], { type: "video/mp4" }));
});

let stocked: Promise<unknown> | undefined;
/** Sets the line in motion; resolves when everything in it is there. */
export function stock() {
  return (stocked ??= window.s4!.first.then(() => {
    const line: Supply<unknown>[] = [inside, terrace, flowers, song, ...(phone() > 1 ? [rings] : []), story],
      carry = async () => {
        for (let next; (next = line.shift()); ) await next.now().catch(() => {});
      };
    return Promise.all(Array.from({ length: [1, 2, 6][net() - 1] }, carry));
  }));
}
