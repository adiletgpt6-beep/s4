import { useEffect, useRef, useState } from "react";
import { net } from "../lib/device";

// The song is cut to loop on the beat. The file repeats its first second at the end,
// so the loop points may sit anywhere inside without an audible seam.
const LOOP = 32.735,
  START = 0.4;
// Its strong beats: one bar lasts BAR seconds, the first bar begins at FIRST, the loop is 18 bars.
export const BAR = LOOP / 18;
const FIRST = 0.88;
/** The song as the film mode needs it (director.ts); silent until <Music> is there. */
export const song = {
  /** Bars since the first strong beat, undefined while no song is heard. */
  bar: (): number | undefined => undefined,
  /** Plays the song from its beginning, unless the guest has switched the sound off. */
  again: () => {},
};
/** The bar with which the song starts again. */
export const UPBEAT = (START - FIRST) / BAR;
// The opening clip has its own sound, which swells as the envelope opens at 3.7 s
// and then rings out. The song rises from under that swell.
const HANDOVER = 3.05,
  RISE = 1;
type Player = {
  play: () => void;
  pause: () => void;
  opening: () => void;
  film: (at: number) => void;
  inside: () => void;
  again: () => void;
  bar: () => number | undefined;
  close: () => void;
};

// Fetched and decoded while the guest looks at the seal, so a tap is heard at once.
const OPENING = "/opening.m4a?v=2";
let ready: Promise<AudioBuffer> | null = null;
const prelude = () => {
  ready ??= fetch(OPENING)
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.arrayBuffer();
    })
    .then((data) => new OfflineAudioContext(2, 1, 48000).decodeAudioData(data));
  ready.catch(() => {
    ready = null;
  });
  return ready;
};

function player(onFail: () => void): Player {
  // "playback" asks for a deep buffer: no crackle while the 3D scenes are busy.
  const ctx = new AudioContext({ latencyHint: "playback" });
  const session = (navigator as Navigator & { audioSession?: { type: string } })
    .audioSession;
  if (session) session.type = "playback";
  const channel = (to: AudioNode, value: number) => {
    const g = ctx.createGain();
    g.gain.value = value;
    g.connect(to);
    return g;
  };
  const volume = channel(ctx.destination, 0),
    singer = channel(volume, 0),
    clip = channel(volume, 1);
  const awake = ctx.resume();
  let scene: "song" | "opening" = "song",
    timer = 0,
    handover = 0,
    // `zero`: the moment of the song's very first sample.
    voice: { source: AudioBufferSourceNode; level: GainNode; zero: number } | null = null,
    began = 0,
    melody: { source: AudioBufferSourceNode; level: GainNode; began: number } | null =
      null;
  const fade = (node: GainNode, to: number, seconds: number) => {
    const g = node.gain,
      t = ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(to, t + seconds);
  };
  const load = (file: string) =>
    fetch(file)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.arrayBuffer();
      })
      .then((data) => ctx.decodeAudioData(data));
  // The same song at half the weight, for slow networks.
  const music = load(net() === 1 ? "/lean/song.m4a" : "/song.m4a"),
    intro = prelude();
  intro.catch(() => {});
  // The song starts from its first beat when it is first needed.
  const sing = (seconds: number, again = false) =>
    music
      .then((buffer) => {
        if (scene !== "song" || ctx.state === "closed") return;
        if (voice && again) {
          fade(voice.level, 0, 0.45);
          voice.source.stop(ctx.currentTime + 0.5);
          voice = null;
        }
        if (!voice) {
          const source = ctx.createBufferSource(),
            level = channel(singer, 1),
            from = again ? START : 0;
          source.buffer = buffer;
          source.loop = true;
          source.loopStart = START;
          source.loopEnd = START + LOOP;
          source.connect(level);
          source.start(0, from);
          voice = { source, level, zero: ctx.currentTime - from };
        }
        fade(singer, 1, seconds);
      })
      .catch(() => {
        if (ctx.state !== "closed") onFail();
      });
  return {
    play() {
      clearTimeout(timer);
      void ctx.resume();
      fade(volume, 0.8, scene === "opening" ? 0.03 : 0.6);
      if (scene === "song") void sing(1.6);
    },
    pause() {
      fade(volume, 0, 0.35);
      timer = window.setTimeout(() => void ctx.suspend(), 450);
    },
    opening() {
      scene = "opening";
      fade(singer, 0, 0.4);
    },
    // Called whenever the picture really starts moving, also after a hitch,
    // so sound and film match.
    film(at) {
      if (scene !== "opening") return;
      began = performance.now() - at * 1000;
      clearTimeout(handover);
      handover = window.setTimeout(
        () => {
          if (scene !== "opening") return;
          scene = "song";
          void sing(RISE);
        },
        Math.max(0, HANDOVER - at) * 1000,
      );
      // The clip is entered at the picture's own position, plus the time the
      // speaker or headphones need, so the two stay together however late it starts.
      Promise.all([intro, awake])
        .then(([buffer]) => {
          if (scene !== "opening" || ctx.state === "closed") return;
          if (melody) {
            // Too small a slip to notice.
            if (Math.abs(melody.began - began) < 50) return;
            fade(melody.level, 0, 0.06);
            melody.source.stop(ctx.currentTime + 0.08);
          }
          const source = ctx.createBufferSource(),
            level = channel(clip, melody ? 0 : 1);
          if (melody) fade(level, 1, 0.06);
          source.buffer = buffer;
          source.connect(level);
          const lag = Math.min(0.4, ctx.outputLatency || ctx.baseLatency || 0);
          source.start(0, (performance.now() - began) / 1000 + lag);
          melody = { source, level, began };
        })
        .catch(() => {
          // Without the clip's sound the song simply begins right away.
          if (scene !== "opening") return;
          scene = "song";
          void sing(1.6);
        });
    },
    inside() {
      if (scene === "song") return;
      // The guest skipped the film.
      clearTimeout(handover);
      scene = "song";
      fade(clip, 0, 0.9);
      melody?.source.stop(ctx.currentTime + 1);
      void sing(RISE);
    },
    again() {
      if (scene === "song") void sing(0.12, true);
    },
    bar() {
      if (!voice || scene !== "song" || ctx.state !== "running") return;
      // What is heard now left the player a moment ago.
      const lag = Math.min(0.4, ctx.outputLatency || ctx.baseLatency || 0);
      return (ctx.currentTime - lag - voice.zero - FIRST) / BAR;
    },
    close() {
      clearTimeout(timer);
      clearTimeout(handover);
      void ctx.close();
    },
  };
}

export default function Music({ label }: { label: string }) {
  const [on, toggle] = useState(false),
    music = useRef<Player | null>(null),
    silenced = useRef(false);
  function set(next: boolean, opening = false) {
    if (next)
      music.current ??= player(() => {
        music.current?.close();
        music.current = null;
        toggle(false);
      });
    if (next) {
      if (opening) music.current!.opening();
      music.current!.play();
    } else music.current?.pause();
    toggle(next);
  }
  const start = useRef(set);
  useEffect(() => {
    start.current = set;
  });
  useEffect(() => {
    // Breaking the seal plays the clip's own sound, unless the guest has switched
    // the sound off. As the envelope opens, it flows into the song.
    // On a slow network the pictures of the cover go first.
    const id = setTimeout(() => void prelude().catch(() => {}), net() === 1 ? 1500 : 0);
    const open = () => {
      if (silenced.current) return;
      start.current(true, true);
    };
    const inside = () => music.current?.inside();
    const film = (e: Event) => music.current?.film((e as CustomEvent<number>).detail);
    song.bar = () => music.current?.bar();
    song.again = () => {
      if (silenced.current) return;
      start.current(true);
      music.current?.again();
    };
    window.addEventListener("s4-film", film);
    window.addEventListener("s4-open", open);
    window.addEventListener("s4-inside", inside);
    return () => {
      clearTimeout(id);
      window.removeEventListener("s4-film", film);
      window.removeEventListener("s4-open", open);
      window.removeEventListener("s4-inside", inside);
      music.current?.close();
      music.current = null;
    };
  }, []);
  useEffect(() => {
    const sync = () => {
      if (!on) return;
      if (document.hidden) music.current?.pause();
      else music.current?.play();
    };
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, [on]);
  return (
    <button
      className="circle"
      data-movie-key
      aria-label={label}
      aria-pressed={on}
      onClick={() => {
        silenced.current = on;
        set(!on);
      }}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      >
        <path d="M9 17V6l11-2v11M9 10l11-2" />
        <ellipse cx="6" cy="17" rx="3" ry="2.5" />
        <ellipse cx="17" cy="15" rx="3" ry="2.5" />
        {!on && <path d="M2 2l20 20" />}
      </svg>
    </button>
  );
}
