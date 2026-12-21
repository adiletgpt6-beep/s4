import { useRef, useState, useEffect } from "react";
// Soft music-box arpeggios. Nothing starts until the guest asks for sound.
function score() {
  const ctx = new AudioContext();
  const chords = [
    [50, 57, 66, 69, 73, 69],
    [47, 54, 62, 66, 69, 66],
    [43, 50, 59, 62, 69, 62],
    [45, 52, 61, 64, 71, 64],
  ];
  let step = 0;
  function note() {
    const row = chords[Math.floor(step / 6) % 4],
      midi = row[step++ % 6];
    const t = ctx.currentTime,
      o = ctx.createOscillator(),
      g = ctx.createGain();
    o.frequency.value = 440 * 2 ** ((midi - 69) / 12);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.065, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(t + 3.3);
  }
  note();
  const id = setInterval(note, 480);
  return () => {
    clearInterval(id);
    void ctx.close();
  };
}
export default function Music({ label }: { label: string }) {
  const [on, toggle] = useState(false),
    stop = useRef<ReturnType<typeof score> | null>(null);
  useEffect(() => {
    function sync() {
      stop.current?.();
      stop.current = on && !document.hidden ? score() : null;
    }
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      stop.current?.();
    };
  }, [on]);
  return (
    <button
      className="circle"
      aria-label={label}
      aria-pressed={on}
      onClick={() => toggle(!on)}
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
