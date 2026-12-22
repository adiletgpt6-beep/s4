import { useCallback, useEffect, useRef, useState } from "react";
import type { dictionary } from "../text";

type Words = ReturnType<typeof dictionary>;

// A golden pen: strokes thin out when the finger moves fast.
function SignPad({
  words,
  onSign,
}: {
  words: Words;
  onSign: (image: string) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    [signed, mark] = useState(false);
  const clear = useCallback(() => {
    const c = ref.current!;
    c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
    mark(false);
    onSign("");
  }, [onSign]);
  useEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext("2d")!,
      ratio = Math.min(2, devicePixelRatio);
    canvas.width = canvas.clientWidth * ratio;
    canvas.height = canvas.clientHeight * ratio;
    const ink = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    for (const [at, color] of [
      [0, "#8a4c1c"],
      [0.35, "#d29a3c"],
      [0.6, "#a8621f"],
      [1, "#dba94d"],
    ] as const)
      ink.addColorStop(at, color);
    ctx.lineCap = ctx.lineJoin = "round";
    let pen: { x: number; y: number; mx: number; my: number; w: number } | null =
      null;
    const at = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return [
        ((e.clientX - r.left) / r.width) * canvas.width,
        ((e.clientY - r.top) / r.height) * canvas.height,
      ];
    };
    const down = (e: PointerEvent) => {
      const [x, y] = at(e);
      canvas.setPointerCapture(e.pointerId);
      pen = { x, y, mx: x, my: y, w: 3 * ratio };
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(x, y, 1.6 * ratio, 0, 7);
      ctx.fill();
      mark(true);
    };
    const move = (e: PointerEvent) => {
      if (!pen) return;
      const [x, y] = at(e),
        mx = (x + pen.x) / 2,
        my = (y + pen.y) / 2;
      const speed = Math.hypot(x - pen.x, y - pen.y) / ratio;
      pen.w += (Math.max(1.5, 4.2 - speed * 0.16) * ratio - pen.w) * 0.35;
      ctx.strokeStyle = ink;
      ctx.lineWidth = pen.w;
      ctx.beginPath();
      ctx.moveTo(pen.mx, pen.my);
      ctx.quadraticCurveTo(pen.x, pen.y, mx, my);
      ctx.stroke();
      Object.assign(pen, { x, y, mx, my });
    };
    const up = () => {
      if (!pen) return;
      pen = null;
      onSign(canvas.toDataURL());
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("lostpointercapture", up);
    return () => {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("lostpointercapture", up);
    };
  }, [onSign]);
  return (
    <div className="signpad">
      {!signed && <span>{words.sign}</span>}
      <canvas ref={ref} role="img" aria-label={words.sign} />
      {signed && (
        <button type="button" onClick={clear}>
          {words.clear} ↺
        </button>
      )}
    </div>
  );
}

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
    [reply, respond] = useState("yes"),
    [count, setCount] = useState(1),
    [ink, setInk] = useState(""),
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
    if (!name.trim()) return;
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
        <h2>{phase === "done" ? d.thanks : d.question}</h2>
        {phase === "done" ? (
          <div role="status">
            {ink && <img className="autograph" src={ink} alt="" />}
            <p>
              {name} · {reply === "yes" ? d.yes + " × " + count : d.no}
            </p>
            <button
              className="btn"
              onClick={() => {
                setInk("");
                go("form");
                onDone(false);
              }}
            >
              {d.edit}
            </button>
          </div>
        ) : (
          <form onSubmit={send}>
            <input
              required
              maxLength={80}
              pattern={String.raw`.*\S.*`}
              aria-label={d.name}
              placeholder={d.name}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <SignPad words={d} onSign={setInk} />
            <div className="choice">
              {["yes", "no"].map((key) => (
                <label key={key} className={reply === key ? "on" : ""}>
                  <input
                    type="radio"
                    name="reply"
                    checked={reply === key}
                    onChange={() => respond(key)}
                  />
                  {key === "yes" ? d.yes : d.no}
                </label>
              ))}
            </div>
            {reply === "yes" && (
              <div className="counter">
                {d.count}
                <button
                  type="button"
                  aria-label="−1"
                  disabled={count <= 1}
                  onClick={() => setCount(count - 1)}
                >
                  −
                </button>
                {count}
                <button
                  type="button"
                  aria-label="+1"
                  disabled={count >= 20}
                  onClick={() => setCount(count + 1)}
                >
                  +
                </button>
              </div>
            )}
            <button className="btn">{d.seal}</button>
          </form>
        )}
        <div className="demo">{d.demo}</div>
      </article>
      {phase === "sealing" && (
        <>
          <div className="envelope" ref={letter} aria-hidden>
            <i className="note">
              {ink ? <img src={ink} alt="" /> : <b>{name}</b>}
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
