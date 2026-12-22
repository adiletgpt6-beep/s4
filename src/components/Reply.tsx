import { useEffect, useRef, useState } from "react";
import type { dictionary } from "../text";

type Words = ReturnType<typeof dictionary>;

export default function Reply({
  words: d,
  guest,
  ornament,
  onDone,
}: {
  words: Words;
  guest: string;
  ornament: React.ReactNode;
  onDone: (done: boolean) => void;
}) {
  const [name, setName] = useState(guest),
    [reply, respond] = useState(""),
    [count, setCount] = useState(1),
    [wish, setWish] = useState(""),
    [phase, go] = useState<"form" | "sealing" | "done">("form");
  const root = useRef<HTMLDivElement>(null),
    letter = useRef<HTMLDivElement>(null),
    dove = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (phase !== "sealing") return;
    let live = true;
    const bird = dove.current!,
      envelope = letter.current!;
    const timers = [
      // The dove picks up the sealed letter and carries it to the car.
      setTimeout(() => {
        const from = envelope.getBoundingClientRect(),
          goal = document.querySelector(".traveller")!.getBoundingClientRect(),
          size = bird.offsetWidth,
          box = root.current!.getBoundingClientRect();
        const px = from.left - box.left + from.width / 2 - size * 0.62,
          py = from.top - box.top + from.height / 2 - size * 0.52,
          gx = goal.left - box.left + goal.width / 2 - size / 2,
          gy = goal.top - box.top + goal.height / 2 - size / 2;
        const place = (x: number, y: number, s: number, r: number) =>
          `translate(${x}px,${y}px) scale(${s}) rotate(${r}deg)`;
        bird.animate(
          [
            { transform: place(-size * 1.6, py - 190, 0.8, 18), opacity: 1 },
            { transform: place(px, py, 1, 4), opacity: 1, offset: 0.36, easing: "ease-in-out" },
            { transform: place(px, py - 8, 1, 0), opacity: 1, offset: 0.46, easing: "cubic-bezier(.5,0,.4,1)" },
            { transform: place((px + gx) / 2 - 60, (py + gy) / 2, 0.8, -14), opacity: 1, offset: 0.74 },
            { transform: place(gx, gy, 0.28, -4), opacity: 1 },
          ],
          { duration: 3300, fill: "forwards", easing: "ease-out" },
        );
        envelope.animate([{ opacity: 1 }, { opacity: 0, scale: 0.55 }], {
          delay: 1180,
          duration: 300,
          fill: "forwards",
        });
      }, 2300),
      setTimeout(() => window.dispatchEvent(new Event("s4-celebrate")), 5550),
      setTimeout(() => {
        if (!live) return;
        go("done");
        onDone(true);
      }, 6300),
    ];
    return () => {
      live = false;
      timers.forEach(clearTimeout);
    };
  }, [phase, onDone]);

  function send(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !reply) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) {
      go("done");
      onDone(true);
    } else go("sealing");
    requestAnimationFrame(() => {
      const box = root.current!;
      window.scrollTo({
        top: scrollY + box.getBoundingClientRect().top - innerHeight * 0.3,
        behavior: still ? "instant" : "smooth",
      });
    });
  }
  return (
    <div className={"reply " + phase} ref={root}>
      <article aria-hidden={phase === "sealing"} inert={phase === "sealing"}>
        {ornament}
        <h2>{phase === "done" ? d.thanks : d.form}</h2>
        {phase === "done" ? (
          <div role="status">
            <p>
              {name} · {reply === "yes" ? d.yes : d.no}
              {reply === "yes" && (
                <>
                  <br />
                  {d.count}: {count}
                </>
              )}
            </p>
            <button
              className="btn"
              onClick={() => {
                go("form");
                onDone(false);
              }}
            >
              {d.edit}
            </button>
          </div>
        ) : (
          <form onSubmit={send}>
            <p className="lead">{d.lead}</p>
            <label className="field">
              {d.name}
              <input
                required
                maxLength={80}
                pattern={String.raw`.*\S.*`}
                autoComplete="name"
                placeholder={d.sample}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <fieldset className="choice">
              <legend>{d.coming}</legend>
              {["yes", "no"].map((key) => (
                <label key={key} className={reply === key ? "on" : ""}>
                  <input
                    type="radio"
                    name="reply"
                    required
                    checked={reply === key}
                    onChange={() => respond(key)}
                  />
                  <i>
                    <svg viewBox="0 0 24 24" aria-hidden>
                      <path d="M12 20S3.5 14.6 3.5 8.9A4.6 4.6 0 0 1 12 6.4a4.6 4.6 0 0 1 8.5 2.5C20.5 14.6 12 20 12 20Z" />
                    </svg>
                  </i>
                  {key === "yes" ? d.yes : d.no}
                </label>
              ))}
            </fieldset>
            {reply === "yes" && (
              <div className="amount">
                {d.count}
                <div>
                  <button
                    type="button"
                    aria-label="−1"
                    disabled={count <= 1}
                    onClick={() => setCount(count - 1)}
                  >
                    −
                  </button>
                  <output key={count}>{count}</output>
                  <button
                    type="button"
                    aria-label="+1"
                    disabled={count >= 20}
                    onClick={() => setCount(count + 1)}
                  >
                    +
                  </button>
                </div>
              </div>
            )}
            {reply && (
              <label className="field note-field">
                {reply === "yes" ? d.wish : d.reason}
                <textarea
                  rows={3}
                  maxLength={500}
                  value={wish}
                  onChange={(e) => setWish(e.target.value)}
                />
              </label>
            )}
            <button className="btn" disabled={!reply}>
              {d.send}
            </button>
          </form>
        )}
        <div className="demo">{d.demo}</div>
      </article>
      {phase === "sealing" && (
        <>
          <div className="envelope" ref={letter} aria-hidden>
            <i className="note">
              <b>{name}</b>
            </i>
            <i className="pocket" />
            <i className="flap" />
            <i className="wax" />
          </div>
          <div className="sprite courier" ref={dove} aria-hidden />
        </>
      )}
    </div>
  );
}
