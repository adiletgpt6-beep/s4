import { useEffect, useRef, useState } from "react";

// The song is cut to loop on the beat. The file repeats its first second at the end,
// so the loop points may sit anywhere inside without an audible seam.
const LOOP = 32.735,
  START = 0.4;
type Player = { play: () => void; pause: () => void; close: () => void };

function player(onFail: () => void): Player {
  // "playback" asks for a deep buffer: no crackle while the 3D scenes are busy.
  const ctx = new AudioContext({ latencyHint: "playback" });
  const session = (navigator as Navigator & { audioSession?: { type: string } })
    .audioSession;
  if (session) session.type = "playback";
  const volume = ctx.createGain();
  volume.gain.value = 0;
  volume.connect(ctx.destination);
  void ctx.resume();
  let wanted = false,
    ready = false,
    timer = 0;
  const fade = (to: number, seconds: number) => {
    const g = volume.gain,
      t = ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(to, t + seconds);
  };
  fetch("/song.m4a")
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.arrayBuffer();
    })
    .then((data) => ctx.decodeAudioData(data))
    .then((buffer) => {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = START;
      source.loopEnd = START + LOOP;
      source.connect(volume);
      source.start();
      ready = true;
      if (wanted) fade(0.8, 2.2);
    })
    .catch(() => {
      if (ctx.state !== "closed") onFail();
    });
  return {
    play() {
      wanted = true;
      clearTimeout(timer);
      void ctx.resume();
      if (ready) fade(0.8, 1.2);
    },
    pause() {
      wanted = false;
      fade(0, 0.35);
      timer = window.setTimeout(() => void ctx.suspend(), 450);
    },
    close() {
      clearTimeout(timer);
      void ctx.close();
    },
  };
}

export default function Music({ label }: { label: string }) {
  const [on, toggle] = useState(false),
    music = useRef<Player | null>(null),
    silenced = useRef(false);
  function set(next: boolean) {
    if (next)
      music.current ??= player(() => {
        music.current?.close();
        music.current = null;
        toggle(false);
      });
    if (next) music.current!.play();
    else music.current?.pause();
    toggle(next);
  }
  const start = useRef(set);
  useEffect(() => {
    start.current = set;
  });
  useEffect(() => {
    // Breaking the seal starts the song, unless the guest has switched it off.
    const open = () => {
      if (!silenced.current) start.current(true);
    };
    window.addEventListener("s4-open", open);
    return () => {
      window.removeEventListener("s4-open", open);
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
