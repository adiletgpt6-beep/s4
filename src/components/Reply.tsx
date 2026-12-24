import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { dictionary } from "../text";
import {
  InvitationNotConnectedError,
  readPersonalInvitation,
  submitInvitationReply,
  type PersonalInvitation,
} from "../lib/invitation-replies";

import { ease, hold, rest } from "./glide";
import { tall } from "./screen";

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
    [phase, go] = useState<"form" | "done">("form"),
    [flying, fly] = useState(false),
    // undefined while a personal link is loading, null for the shared link.
    [personal, know] = useState<PersonalInvitation | null>(),
    [lost, lose] = useState(false),
    [saved, keep] = useState(false),
    [sending, wait] = useState(false),
    [problem, report] = useState<"" | "nameless" | "failed" | "unlinked">("");
  const root = useRef<HTMLDivElement>(null),
    dove = useRef<HTMLDivElement>(null),
    who = useRef<HTMLInputElement>(null),
    settle = useRef(false);

  useLayoutEffect(() => {
    // The thank-you card is much shorter than the form. It appears where the
    // guest was looking instead of sending the page up or down.
    if (phase !== "done" || !settle.current) return;
    settle.current = false;
    rest();
    const box = root.current!.getBoundingClientRect();
    window.scrollBy({
      top: box.top - (tall() - box.height) / 2,
      behavior: "instant",
    });
  }, [phase]);

  useEffect(() => {
    const controller = new AbortController();
    let timer = 0;
    const load = (left: number): Promise<void> =>
      readPersonalInvitation(controller.signal)
        .then((invitation) => {
          if (controller.signal.aborted) return;
          lose(false);
          know(invitation);
          if (!invitation) return;
          setName(invitation.name);
          if (!invitation.reply) return;
          // This guest has already answered: show the saved answer.
          respond(invitation.reply.attend);
          setCount(invitation.reply.people);
          setWish(invitation.reply.note ?? "");
          keep(true);
          go("done");
        })
        .catch(() => {
          if (controller.signal.aborted) return;
          lose(true);
          // The network may come back while the guest is still looking at the page.
          if (left) timer = window.setTimeout(load, 20000, left - 1);
        });
    void load(8);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, []);

  useEffect(() => {
    if (!flying) return;
    // The answer is already on the screen. A dove takes it to the moon over the valley,
    // in the painted scenes to the car.
    const bird = dove.current!,
      box = root.current!.getBoundingClientRect(),
      goal =
        document.querySelector(document.querySelector(".voyage") ? ".moon" : ".traveller")?.getBoundingClientRect() ??
        // Light quality has no car: the dove flies off to the upper corner.
        new DOMRect(box.right - 40, -160, 0, 0),
      size = bird.offsetWidth,
      px = box.width / 2 - size * 0.62,
      py = -size * 0.62,
      gx = goal.left - box.left + goal.width / 2 - size / 2,
      gy = goal.top - box.top + goal.height / 2 - size / 2;
    const place = (x: number, y: number, scale: number, turn: number) =>
      `translate(${x}px,${y}px) scale(${scale}) rotate(${turn}deg)`;
    const flight = bird.animate(
      [
        { transform: place(-size * 1.6, py - 120, 0.8, 18), opacity: 1 },
        { transform: place(px, py, 1, 4), opacity: 1, offset: 0.36, easing: "ease-in-out" },
        { transform: place(px, py - 8, 1, 0), opacity: 1, offset: 0.46, easing: "cubic-bezier(.5,0,.4,1)" },
        { transform: place((px + gx) / 2 - 60, (py + gy) / 2, 0.8, -14), opacity: 1, offset: 0.74 },
        { transform: place(gx, gy, 0.28, -4), opacity: 1 },
      ],
      { delay: 350, duration: 3000, easing: "ease-out" },
    );
    flight.onfinish = () => {
      window.dispatchEvent(new Event("s4-celebrate"));
      fly(false);
    };
    return () => flight.cancel();
  }, [flying]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if ((reply !== "yes" && reply !== "no") || sending) return;
    if (!name.trim()) {
      const field = who.current!;
      report("nameless");
      field.focus({ preventScroll: true });
      ease(
        () => scrollY + field.getBoundingClientRect().top - innerHeight * 0.3,
        700,
      );
      return;
    }
    report("");
    wait(true);
    try {
      const answer = await submitInvitationReply(
        reply,
        reply === "yes" ? count : null,
        name,
        wish,
        saved,
      );
      respond(answer.attend);
      setCount(answer.people);
      setWish(answer.note ?? "");
      keep(true);
    } catch (error) {
      report(error instanceof InvitationNotConnectedError ? "unlinked" : "failed");
      return;
    } finally {
      wait(false);
    }
    // Only an answer that has really been saved gets here.
    settle.current = true;
    (document.activeElement as HTMLElement | null)?.blur();
    go("done");
    // Fireworks and the dove are for those who are coming.
    onDone(reply === "yes");
    fly(reply === "yes" && !matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  function edit() {
    fly(false);
    go("form");
    onDone(false);
    // Bring the reopened form under the header, where all of it can be seen.
    requestAnimationFrame(() =>
      ease(() => scrollY + root.current!.getBoundingClientRect().top - 84, 700),
    );
  }
  return (
    <div className={"reply " + phase} ref={root}>
      <article>
        {ornament}
        <h2>{phase !== "done" ? d.form : reply === "yes" ? d.thanks : d.noted}</h2>
        {phase === "done" ? (
          <div role="status">
            <p>
              {reply === "yes"
                ? d.awaited.replace("#", d.guests.split("|")[count === 1 ? 0 : 1].replace("#", String(count)))
                : d.accepted}
            </p>
            <p className="sent-as">
              {name} · {reply === "yes" ? d.yes : d.no}
              {wish.trim() && <q>{wish.trim()}</q>}
            </p>
            <button className="btn" onClick={edit}>
              {d.edit}
            </button>
          </div>
        ) : lost ? (
          <p role="alert">{d.lost}</p>
        ) : (
          <form onSubmit={send} aria-busy={sending} noValidate>
            {d.lead && <p className="lead">{d.lead}</p>}
            <label className="field">
              {d.name}
              <input
                ref={who}
                required
                aria-invalid={problem === "nameless"}
                maxLength={120}
                readOnly={!!personal}
                pattern={String.raw`.*\S.*`}
                autoComplete="name"
                placeholder={d.sample}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (problem === "nameless") report("");
                }}
              />
              {problem === "nameless" && (
                <span className="problem" role="alert">
                  {d.nameless}
                </span>
              )}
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
                    onChange={(e) => {
                      hold(e.target.parentElement!);
                      respond(key);
                    }}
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
            <button className="btn" disabled={!reply || sending || personal === undefined}>
              {d.send}
            </button>
            {problem && problem !== "nameless" && (
              <p className="problem" role="alert">
                {d[problem]}
              </p>
            )}
          </form>
        )}
      </article>
      {flying && <div className="sprite courier" ref={dove} aria-hidden />}
    </div>
  );
}
