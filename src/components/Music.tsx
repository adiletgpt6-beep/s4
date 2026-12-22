import { useEffect, useRef, useState } from "react";

// The song is cut to loop on the beat. The file repeats its first second at the end,
// so the loop points may sit anywhere inside without an audible seam.
const LOOP = 32.735,
  START = 0.4;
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
  close: () => void;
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
    song = channel(volume, 0),
    prelude = channel(volume, 1);
  void ctx.resume();
  let scene: "song" | "opening" = "song",
    timer = 0,
    handover = 0,
    playing = false,
    melody: AudioBufferSourceNode | null = null;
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
  const music = load("/song.m4a"),
    intro = load("/opening.m4a");
  intro.catch(() => {});
  // The song starts from its first beat when it is first needed.
  const sing = (seconds: number) =>
    music
      .then((buffer) => {
        if (scene !== "song" || ctx.state === "closed") return;
        if (!playing) {
          const source = ctx.createBufferSource();
          source.buffer = buffer;
          source.loop = true;
          source.loopStart = START;
          source.loopEnd = START + LOOP;
          source.connect(song);
          source.start();
          playing = true;
        }
        fade(song, 1, seconds);
      })
      .catch(() => {
        if (ctx.state !== "closed") onFail();
      });
  return {
    play() {
      clearTimeout(timer);
      void ctx.resume();
      fade(volume, 0.8, 0.6);
      if (scene === "song") void sing(1.6);
    },
    pause() {
      fade(volume, 0, 0.35);
      timer = window.setTimeout(() => void ctx.suspend(), 450);
    },
    opening() {
      scene = "opening";
      fade(song, 0, 0.4);
    },
    // Called when the picture really starts moving, so sound and film match.
    film(at) {
      if (scene !== "opening" || melody || handover) return;
      const began = performance.now() - at * 1000,
        passed = () => (performance.now() - began) / 1000;
      handover = window.setTimeout(
        () => {
          if (scene !== "opening") return;
          scene = "song";
          void sing(RISE);
        },
        Math.max(0, HANDOVER - at) * 1000,
      );
      intro
        .then((buffer) => {
          if (scene !== "opening" || ctx.state === "closed") return;
          melody = ctx.createBufferSource();
          melody.buffer = buffer;
          melody.connect(prelude);
          melody.start(0, passed());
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
      fade(prelude, 0, 0.9);
      melody?.stop(ctx.currentTime + 1);
      void sing(RISE);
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
    void fetch("/opening.m4a").catch(() => {});
    const open = () => {
      if (silenced.current) return;
      start.current(true, true);
    };
    const inside = () => music.current?.inside();
    const film = (e: Event) => music.current?.film((e as CustomEvent<number>).detail);
    window.addEventListener("s4-film", film);
    window.addEventListener("s4-open", open);
    window.addEventListener("s4-inside", inside);
    return () => {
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
