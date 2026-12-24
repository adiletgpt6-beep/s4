/**
 * The first moments of the invitation. Works while the page is still being read, long before the
 * program has arrived: judges the phone and the network, calls for the cover and its letters, lets
 * the day come up on the envelope, brings the opening film into memory and lets the guest break
 * the seal at once. The program (Invitation, Music, device.ts) goes on from here. On a slow network
 * it is called for only after the film and its sound, because the guest does not need it earlier.
 *
 * layout.tsx prints this function into the page as text, so it may use nothing from outside.
 */
export type Level = 1 | 2 | 3;
export type Early = {
  /** Strength of the phone: 1 weak, 2 medium, 3 strong. */
  phone: () => Level;
  /** Speed in Mbit/s at which the files of the page have arrived; undefined while too little is known. */
  speed: () => number | undefined;
  /** A level asked for in the address (?phone=1&net=3), otherwise 0. */
  asked: (name: "phone" | "net") => Level | 0;
  /** Pictures are taken as "avif" where the browser reads it, about half the weight. */
  kind: "avif" | "webp";
  /** The picture of the closed envelope in the size that has been chosen. */
  cover: string;
  /** Size of the opening film: /film/open-1.mp4 to open-4.mp4; 0 while nothing is decided. */
  film: number;
  /** Starts the opening film, from memory if it is there already; `again` after a failure. */
  roll: (again?: boolean) => Promise<void>;
  /** The sound of the opening, ready to be played. */
  voice: () => Promise<AudioBuffer>;
  /** The painted flowers: they show themselves as soon as they are there. */
  flowers: () => Promise<void>;
  /** The opening is in memory (or the guest cannot wait for it): the rest may be fetched now. */
  first: Promise<void>;
  /** A button of the cover that was pressed before the program was there: it is pressed once more. */
  wish?: HTMLElement;
  /** The guest has broken the seal before the program was there. */
  tapped?: boolean;
  /** Made by that tap: browsers let a page play sound only from inside a tap. */
  sound?: AudioContext;
  /** The sound of the opening that has been started with it. */
  melody?: { source: AudioBufferSourceNode; level: GainNode; began: number };
  /** The program has taken over. */
  ready?: boolean;
};
declare global {
  interface Window {
    s4?: Early;
    /** Calls for the program. Comes from scripts/order.mjs, missing in development. */
    s4Program?: () => void;
  }
}
type Hints = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean; effectiveType?: string; downlink?: number };
};

export function early(
  /** Font files for the names and for the small words of the cover, by language. */
  letters: Record<string, string[][]>,
  /** Title and names on the cover, by language. */
  words: Record<string, string[]>,
) {
  const root = document.documentElement,
    query = new URLSearchParams(location.search),
    nav = navigator as Hints,
    link = nav.connection ?? {},
    memory = nav.deviceMemory,
    wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

  // ---- What the guest has ------------------------------------------------------------------------
  const asked = (name: "phone" | "net") => {
    const level =
      Number(query.get(name)) || ["light", "medium", "high"].indexOf(query.get("quality") ?? "") + 1;
    return (level === 1 || level === 2 || level === 3 ? level : 0) as Level | 0;
  };
  let strength = asked("phone");
  function phone(): Level {
    if (strength) return strength;
    const cores = nav.hardwareConcurrency || 4,
      // iPhones hide their memory and report fewer cores than they have: only the sum judges them.
      told =
        !memory && /iPhone|iPad|Macintosh/.test(nav.userAgent)
          ? 3
          : (memory ?? 6) <= 2 || cores <= 2
            ? 1
            : (memory ?? 6) <= 4 || cores <= 4
              ? 2
              : 3;
    // A small sum: 2-3 ms on a strong phone, 12 and more on a weak one. The best of a few
    // runs counts: the page is busy loading, one run alone would be unfair.
    const cells = new Float32Array(2048);
    let best = 99,
      x = 0.5;
    for (let run = 0; run < 4 && best > 5; run++) {
      const start = performance.now();
      for (let i = 0; i < 60_000; i++) {
        x = Math.sin(x * 1.7 + i) * 0.5 + 0.5;
        cells[i & 2047] += x * cells[(i * 7) & 2047] * 0.5 + x;
      }
      if (cells[5] >= 0) best = Math.min(best, performance.now() - start);
    }
    return (strength = Math.min(told, best > 11 ? 1 : best > 6 ? 2 : 3) as Level);
  }
  function speed() {
    const spans: number[][] = [];
    let bytes = 0,
      busy = 0,
      end = 0;
    for (const file of [
      ...performance.getEntriesByType("navigation"),
      ...performance.getEntriesByType("resource"),
    ] as PerformanceResourceTiming[]) {
      // Files from the browser's own store say nothing about the network.
      if (!file.transferSize || !file.encodedBodySize || !file.responseEnd) continue;
      bytes += file.encodedBodySize;
      spans.push([file.responseStart, file.responseEnd]);
    }
    if (bytes < 40_000) return;
    for (const [from, to] of spans.sort((a, b) => a[0] - b[0])) {
      busy += Math.max(0, to - Math.max(from, end));
      end = Math.max(end, to);
    }
    return (bytes * 8) / 1000 / Math.max(1, busy);
  }
  // Known before anything has been fetched: the browser's own opinion, or a very slow first answer.
  const [page] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[],
    slow =
      !!link.saveData ||
      /2g|3g/.test(link.effectiveType ?? "") ||
      (link.downlink ?? 9) < 1.5 ||
      (page && page.connectEnd - page.connectStart > 700),
    lean =
      asked("phone") || asked("net")
        ? asked("phone") === 1 || asked("net") === 1
        : slow || (memory ?? 6) <= 2;
  if (lean) root.dataset.cover = "lean";

  // ---- The cover ---------------------------------------------------------------------------------
  let lang = query.get("lang");
  try {
    lang ||= localStorage.getItem("s4-lang");
  } catch {}
  if (!lang || !Object.keys(words).includes(lang)) lang = root.lang;
  const kind = CSS.supports("background-image", 'image-set(url(a.avif) type("image/avif"))') ? "avif" : "webp",
    folder = lean ? "/lean/" : "/";
  const ahead = (as: string, href: string) =>
    new Promise<void>((done) => {
      const el = document.createElement("link");
      el.rel = "preload";
      el.as = as;
      el.href = href;
      if (as === "font") el.crossOrigin = "";
      else el.fetchPriority = "high";
      el.onload = el.onerror = () => done();
      document.head.append(el);
    });
  void ahead("image", folder + "seal." + kind);
  const [names, small] = letters[lang],
    written = Promise.all(names.map((file) => ahead("font", file)));
  const picture = (name: string) => {
    const img = new Image();
    img.src = folder + name + "." + kind;
    return img.decode().catch(() => {});
  };
  const parsed = new Promise<void>((done) =>
    document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", () => done()) : done(),
  );
  void parsed.then(() => {
    // The page is printed in one language; the guest's own comes with the first picture.
    const put = (selector: string, text?: string | null) => {
      const el = document.querySelector(selector);
      if (el && text && !s4.ready) el.textContent = text;
    };
    const dear = query.get("guest_greet_" + lang)?.trim();
    if (lang !== root.lang) {
      root.lang = lang;
      put(".tongue-button span", lang.toUpperCase());
      put(".coverText small", words[lang][0]);
      put(".coverText strong", words[lang][1]);
    }
    if (dear && dear.length <= 160 && !/[<>\p{Cc}\p{Cf}]/u.test(dear)) {
      put(".coverText .guest", dear);
      if (dear.length > 46) document.querySelector(".coverText .guest")?.classList.add("long");
    }
  });

  // ---- The opening film --------------------------------------------------------------------------
  // On mobile data phones fetch a film only after a tap, so it is brought by hand.
  let reel: Promise<void> | undefined,
    stop: AbortController | undefined,
    left = Infinity,
    rate = 0;
  const video = () => document.querySelector<HTMLVideoElement>(".intro video")!,
    file = () => `/film/open-${s4.film}.mp4`;
  /** The largest film that is sure to come faster than it plays and that suits the phone. */
  function choose() {
    if (s4.film) return;
    const net = asked("net");
    let known: number | undefined;
    try {
      known = Number(localStorage.getItem("s4-speed")) || undefined;
    } catch {}
    rate = net
      ? [0.5, 4, 40][net - 1]
      : link.saveData
        ? 0.5
        : (speed() ?? (slow ? 0.9 : (known ?? link.downlink ?? 4)));
    s4.film = Math.min([2, 3, 4][phone() - 1], rate < 1 ? 1 : rate < 2.2 ? 2 : rate < 5 ? 3 : 4);
  }
  async function bring() {
    stop = new AbortController();
    const answer = await fetch(file(), { signal: stop.signal });
    if (!answer.ok || !answer.body) throw new Error(String(answer.status));
    left = Number(answer.headers.get("content-length")) || Infinity;
    const reader = answer.body.getReader(),
      parts: BlobPart[] = [];
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
      left -= value.length;
    }
    await parsed;
    const el = video();
    if (el.getAttribute("src")) return;
    el.preload = "auto";
    el.src = URL.createObjectURL(new Blob(parts, { type: "video/mp4" }));
  }
  async function roll(again?: boolean) {
    const el = video();
    choose();
    if (again) {
      s4.film = 1;
      el.removeAttribute("src");
    }
    el.style.visibility = "visible";
    el.muted = true;
    // From inside the tap: this unlocks the player even where only a tap may start a film.
    const started = el.play();
    if (el.getAttribute("src") && !el.error) return started;
    started?.catch(() => {});
    // Almost there: wait for the rest. Otherwise it is watched while it comes.
    if (!again && left < rate * 100_000) await reel?.catch(() => {});
    if (!el.getAttribute("src") || el.error) {
      stop?.abort();
      el.src = file();
    }
    return el.play();
  }
  let sound: Promise<AudioBuffer> | undefined;
  const voice = () => {
    sound ??= fetch(s4.film === 1 ? "/lean/opening.m4a?1" : "/opening.m4a?3")
      .then((answer) => {
        if (!answer.ok) throw new Error(String(answer.status));
        return answer.arrayBuffer();
      })
      .then((data) => new OfflineAudioContext(2, 1, 48000).decodeAudioData(data));
    sound.catch(() => (sound = undefined));
    return sound;
  };

  let garden: Promise<void> | undefined;
  const flowers = () => (garden ??= picture("garden").then(() => void (root.dataset.garden = "")));
  const program = () => void parsed.then(() => window.s4Program?.());
  let rest = () => {};
  const s4: Early = (window.s4 = {
    phone,
    speed,
    asked,
    kind,
    cover: folder + "seal." + kind,
    film: 0,
    roll,
    voice,
    flowers,
    first: new Promise<void>((done) => (rest = done)),
  });

  // The page itself came in a moment: nothing has to wait for anything.
  void parsed.then(() => {
    const net = asked("net");
    if (net ? net === 3 : !slow && page?.transferSize > 15_000 && page.responseEnd - page.responseStart < 60) program();
  });
  const cover = picture("seal");
  void cover.then(async () => {
    for (const file of small) void ahead("font", file);
    // Only now is there something to judge the network by.
    choose();
    if (!video().getAttribute("src")) reel = bring();
    reel?.catch(() => {});
    if (rate < 2) {
      // One thing after another, in the order in which the guest meets them.
      await reel?.catch(() => {});
      await voice().catch(() => {});
      program();
    } else {
      program();
      await Promise.allSettled([reel, voice(), flowers()]);
    }
    rest();
  });
  // The program lights the seal with a flying spark. Where it comes late, the day comes without it.
  void Promise.all([cover, Promise.race([written, wait(2500)])]).then(async () => {
    if (rate >= 2) await wait(Math.max(0, 1700 - performance.now()));
    if (!s4.ready) root.dataset.dawn = "";
  });

  // ---- A tap before the program is there ---------------------------------------------------------
  document.addEventListener("click", (e) => {
    const button = (e.target as Element).closest("button");
    if (s4.ready || s4.tapped || !button) return;
    const seal = button.matches(".seal");
    if (seal || button.matches(".circle"))
      try {
        s4.sound ??= new AudioContext({ latencyHint: "playback" });
        void s4.sound.resume();
      } catch {}
    if (!seal) {
      // The language and the sound need the program: it is called at once.
      delete s4.wish?.dataset.wish;
      s4.wish = button;
      button.dataset.wish = "";
      return program();
    }
    s4.tapped = true;
    root.dataset.tapped = "waiting";
    const el = video(),
      ctx = s4.sound;
    el.addEventListener("timeupdate", () => {
      // The film's own cut is covered by golden light. With the program Burst.tsx looks after that.
      if (!s4.ready && el.currentTime > 2.85) root.dataset.light = "";
    });
    el.addEventListener("playing", async () => {
      root.dataset.tapped = "";
      const buffer = await voice().catch(() => {});
      // Once the program is there, it plays the sound by itself.
      if (!ctx || !buffer || s4.ready || s4.melody || el.ended) return;
      const source = ctx.createBufferSource(),
        level = ctx.createGain();
      source.buffer = buffer;
      level.gain.value = 0.8;
      source.connect(level).connect(ctx.destination);
      source.start(0, el.currentTime + Math.min(0.4, ctx.outputLatency || ctx.baseLatency || 0));
      s4.melody = { source, level, began: performance.now() - el.currentTime * 1000 };
    });
    roll().catch(() => {});
  });
}
