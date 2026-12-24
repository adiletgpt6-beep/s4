import { useEffect, useMemo, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { wedding, type Lang } from "../config";
import { calendarWords, dictionary } from "../text";
import { calendarLink } from "../lib/event";
import { couple } from "../lib/letters";
import { pictures } from "../lib/program";
import { pictured, stock } from "../lib/supplies";
import { tale } from "../tale";
import { Garland, Journey, Petals, Starlight } from "./Garden";
import { ease } from "./glide";
import Keepsakes from "./Keepsakes";
import { Curtain, Reel, Remote, useMovie } from "./Movie";
import Reply from "./Reply";
import Tale from "./Tale";
import Terrace from "./Terrace";
import { useStory } from "./useStory";
import { useLeft, Valley, Voyage } from "./Voyage";
import { Fly, Medallion, Scene, Scroll, Sky, Swing, Traveller } from "./World";
import Wreath from "./Wreath";

const wait = (ms: number) => new Promise((next) => setTimeout(next, ms));
function Ornament() {
  return (
    <svg
      className="ornament"
      viewBox="0 0 200 40"
      fill="none"
      stroke="currentColor"
      aria-hidden
    >
      <path d="M4 22Q55 25 75 19T100 30Q105 13 125 19T196 22M100 30C75 23 69 32 62 36M100 30C125 23 131 32 138 36M100 28Q88 17 100 3Q112 17 100 28ZM90 17Q73 16 72 6Q84 6 90 17ZM110 17Q127 16 128 6Q116 6 110 17Z" />
      <circle cx="100" cy="35" r="2" fill="currentColor" />
    </svg>
  );
}
const date = new Date(wedding.date),
  tz = "Asia/Bishkek";
const pad = (n: number) => String(n).padStart(2, "0");
function Countdown({ units }: { units: string }) {
  const left = useLeft();
  return (
    <div className="clock">
      {units.split("|").map((u, i) => (
        <div key={u}>
          {pad(left[i])}
          <small>{u}</small>
        </div>
      ))}
    </div>
  );
}

/** Everything behind the seal. It is a program of its own, fetched while the opening plays. */
export default function Inside({
  lang,
  guest,
  dear,
  text,
  light,
  alive,
  wake,
  answer,
  video,
  header,
}: {
  lang: Lang;
  /** The name in the personal link, and how the guest is addressed. */
  guest: string;
  dear: { text: string; one: boolean } | null;
  /** The couple's own words, set in the client admin. */
  text?: unknown;
  /** A weak phone: fewer sparks, no 3D. */
  light: boolean;
  /** The second half is a flight through a valley in 3D where the phone can take it. */
  alive: boolean;
  wake: (alive: boolean) => void;
  /** Glides to the reply form. */
  answer: () => void;
  video: RefObject<HTMLVideoElement | null>;
  /** The film's button stands there. */
  header: HTMLElement | null;
}) {
  const [done, confirm] = useState(false),
    chapters = useMemo(() => tale(lang), [lang]),
    d = dictionary(lang),
    names = couple(lang).join(" & "),
    venue = ["uz", "tr", "en"].includes(lang) ? wedding.venueLatin : wedding.venue,
    long = !!dear && dear.text.length > 46,
    greeting = dear && <span className={long ? "guest long" : "guest"}>{dear.text}</span>;
  const movie = useMovie(true);
  useStory(video);
  useEffect(() => {
    const { dataset } = document.querySelector<HTMLElement>(".sheet")!;
    if (movie.show) dataset.movie = movie.show;
    else delete dataset.movie;
  }, [movie.show]);
  useEffect(() => {
    // Far scenes fetch their pictures one after another, once everything that comes before them
    // is there; whichever the guest comes close to goes first.
    const scenes = [...document.querySelectorAll("main > section, footer")];
    const ready = (el: Element) => el.classList.add("due");
    ready(scenes[0]);
    let gone = false;
    void Promise.all([stock(), wait(900)]).then(async () => {
      for (const el of scenes) {
        // The flight through the valley may soon take the place of these scenes.
        for (let n = 0; n < 30 && !gone && el.matches(".countdown") && document.querySelector(".valley[data-wait]"); n++)
          await wait(500);
        if (gone) return;
        if (el.classList.contains("due")) continue;
        ready(el);
        await pictured(el);
      }
    });
    const close = window.IntersectionObserver
      ? new IntersectionObserver(
          (entries) => entries.forEach((e) => e.isIntersecting && ready(e.target)),
          { rootMargin: "250% 0px" },
        )
      : undefined;
    scenes.forEach((el) => (close ? close.observe(el) : ready(el)));
    return () => {
      gone = true;
      close?.disconnect();
    };
  }, [alive]);
  useEffect(() => {
    const sections = document.querySelectorAll("main section,footer");
    if (!window.IntersectionObserver) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) {
            e.target.classList.add("visible");
            observer.unobserve(e.target);
          }
      },
      { threshold: 0.06 },
    );
    sections.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [alive]);
  // Many browsers ship without Kyrgyz, Kazakh or Uzbek dates and fall back to English.
  const fmt = (options: Intl.DateTimeFormatOptions, dt = date) => {
    const own = calendarWords[lang];
    if (!own) return dt.toLocaleDateString(lang, { ...options, timeZone: tz });
    const local = new Date(+dt + 6 * 3600000);
    if (options.month)
      return own.months.split(" ")[local.getUTCMonth()] + " " + local.getUTCFullYear();
    const list = options.weekday === "long" ? own.days : own.short;
    return list.split(" ")[(local.getUTCDay() + 6) % 7];
  };
  const [year, month, day] = wedding.date.slice(0, 10).split("-").map(Number);
  const first = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const calendar = calendarLink(lang, navigator.userAgent);
  return (
    <>
      <Starlight light={light} celebrate={done} />
      <Curtain movie={movie} words={d} />
      {header && createPortal(<Remote movie={movie} words={d} />, header)}
      <div className="gleam" aria-hidden />
      <Sky light={light} alive={alive} />
      {!light && (
        <Valley
          alive={alive}
          onReady={wake}
          words={{ venue, hello: d.welcome, names: ["uz", "tr", "en"].includes(lang) ? wedding.latin : wedding.names }}
        />
      )}
        <main>
          {!light && <Keepsakes />}
          <section className="hero">
            <Terrace light={light}>
              <div className="sprite vine left" aria-hidden />
              <div className="sprite vine right" aria-hidden />
              <Petals />
              <div className="flight" aria-hidden>
                <div className="sprite butterfly" />
              </div>
              <div className="words">
                {greeting}
                <small>{d.title}</small>
                <h1>
                  <span>{names.split(" & ")[0]}</span>
                  <em>&amp;</em>
                  <span>{names.split(" & ")[1]}</span>
                </h1>
                <div className="date">
                  {pad(day)} · {pad(month)} · {year}
                </div>
              </div>
              <div className="onward">
                {movie.ready && <Reel onClick={movie.start}>{d.movie}</Reel>}
                <a
                  href="#cinema-entry"
                  aria-label={d.scroll}
                  onClick={(e) => {
                    e.preventDefault();
                    const next = document.querySelector("#cinema-entry")!;
                    ease(() => scrollY + next.getBoundingClientRect().top, 2600);
                  }}
                >
                  ⌄
                </a>
              </div>
            </Terrace>
          </section>
          <div className="view" aria-hidden="true" id="cinema-entry" />
          <section className="jewel rings">
            <div className="stage">
              <div className="orbit" />
              <div className="gauge" aria-hidden>
                <i />
              </div>
              <div className="cue" aria-hidden>
                {d.scroll}
                <i />
              </div>
              <small>{d.rings}</small>
              <div className="finish">
                <div className="engraving">{names}</div>
                <button className="spin">{d.spin} ↻</button>
              </div>
            </div>
          </section>
          <section className="story">
            <Tale heading={d.story} names={names} chapters={chapters} light={light} />
            <article>
              <Ornament />
              <h2 className={long ? "long" : undefined}>{dear?.text ?? d.hello}</h2>
              <p>{typeof text === "string" && text ? text : dear?.one ? d.inviteOne : d.invite}</p>
              <div className="signature">{names}</div>
            </article>
          </section>
          {alive ? (
            <Voyage words={d} weekday={fmt({ weekday: "long" })} venue={venue} calendar={calendar} />
          ) : (
            <>
              <section className="countdown" id="invite">
                <Scene>
                  <Fly
                    className="scape villa"
                    from={[0, 0.7]}
                    to={[-1.15, 0]}
                    at={[-0.7, 0.05, 1, 1.6]}
                    drift={0.05}
                  />
                  <Fly
                    className="hang"
                    from={[0, -0.95, -7]}
                    to={[-1.3, 0, 9]}
                    at={[-0.15, 0.5, 1, 1.5]}
                    drift={0.03}
                  >
                    <Swing>
                      <div className="wreath">
                        <Wreath />
                        <h3>{d.left}</h3>
                        <Countdown units={d.units} />
                      </div>
                    </Swing>
                  </Fly>
                  <Fly
                    className="corner tl"
                    from={[-0.8, -0.1, -50]}
                    to={[-0.9, 0, -20]}
                    at={[-0.1, 0.4, 1, 1.35]}
                    drift={0.08}
                  >
                    <i className="sprite vine" aria-hidden />
                  </Fly>
                  <Fly
                    className="corner tr"
                    from={[0.8, -0.1, 50]}
                    to={[-1.7, 0, -20]}
                    at={[0, 0.5, 1, 1.45]}
                    drift={0.08}
                  >
                    <i className="sprite vine" aria-hidden />
                  </Fly>
                  <Fly
                    className="corner br"
                    from={[1, 0.15, 40]}
                    to={[-1.9, 0.05, -30]}
                    at={[0.2, 0.7, 0.95, 1.4]}
                    drift={0.14}
                  >
                    <i className="sprite vine" aria-hidden />
                  </Fly>
                </Scene>
              </section>
              <section className="calendar">
                <Scene>
                  <Fly
                    className="corner bl"
                    from={[1.6, 0, 40]}
                    to={[-0.9, 0, -30]}
                    at={[0, 0.5, 0.9, 1.3]}
                    drift={0.12}
                  >
                    <i className="sprite vine" aria-hidden />
                  </Fly>
                  <Fly
                    className="moth"
                    from={[1.1, -0.2, 60]}
                    to={[-1.1, -0.5, -50]}
                    at={[0.15, 0.75, 0.9, 1.4]}
                    drift={0.3}
                  >
                    <i className="sprite butterfly" aria-hidden />
                  </Fly>
                  <Fly
                    className="middle"
                    from={[1.25, 0.03, 9]}
                    to={[-1.25, 0, -7]}
                    at={[0, 0.5, 0.95, 1.4]}
                  >
                    <div className="card" data-fit=".17">
                <div className="sprite vine" aria-hidden />
                <small>
                  {fmt({ weekday: "long" })} · {wedding.schedule[0]}
                </small>
                <h2>{fmt({ month: "long", year: "numeric" })}</h2>
                <div className="grid">
                  {Array.from({ length: 7 }, (_, i) => (
                    <small key={i}>
                      {fmt(
                        { weekday: "short" },
                        new Date(Date.UTC(2024, 0, 1 + i)),
                      )}
                    </small>
                  ))}
                  {Array.from(
                    { length: new Date(Date.UTC(year, month, 0)).getUTCDate() },
                    (_, i) => (
                      <span
                        key={i}
                        style={i === 0 ? { gridColumnStart: first + 1 } : undefined}
                        className={day === i + 1 ? "selected" : ""}
                      >
                        {i + 1}
                      </span>
                    ),
                  )}
                </div>
                <a
                  className="btn"
                  href={calendar}
                  target={calendar.startsWith("/") ? undefined : "_blank"}
                  rel="noreferrer"
                >
                  {d.save} ↗
                </a>
                    </div>
                  </Fly>
                </Scene>
              </section>
              <section className="program">
                <Scroll>
                  <Ornament />
                  <h2>{d.plan}</h2>
                  <ol>
                    {d.events.split("|").map((x, i) => (
                      <li key={x}>
                        <Medallion kind={pictures[i]} />
                        <div>
                          <time>{wedding.schedule[i]}</time>
                          <span>{x}</span>
                        </div>
                      </li>
                    ))}
                  </ol>
                </Scroll>
              </section>
              <section className="venue">
                <Journey venue={venue} />
                <article>
                  <small>{d.place}</small>
                  <h2>«{venue}»</h2>
                  <p>
                    {d.hall}
                    <br />
                    {d.address}
                  </p>
                  <a
                    className="btn"
                    href={wedding.map}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <img src="/2gis.webp" alt="2ГИС" width="26" height="26" /> {d.map} ↗
                  </a>
                </article>
              </section>
              <section className="dress">
                <Scene>
                  <Fly
                    className="scape dinner"
                    from={[0, 0.8]}
                    to={[-1.15, 0]}
                    at={[-0.7, 0.1, 1.3, 1.85]}
                    drift={0.04}
                  />
                  <Fly
                    className="lights"
                    from={[0, -0.4]}
                    to={[-1.2, 0]}
                    at={[-0.1, 0.35, 1.3, 1.8]}
                  >
                    <Garland />
                  </Fly>
                  <Fly
                    className="heading"
                    from={[1.1, 0, 5]}
                    to={[-1.2, 0, -5]}
                    at={[-0.05, 0.4, 1.25, 1.65]}
                  >
                    <h2>{d.dress}</h2>
                    <p>{d.palette}</p>
                  </Fly>
                  <div className="colors">
                    {wedding.colors.map((color, i) => (
                      <Fly
                        key={color}
                        from={[1.2, 0.1, 300]}
                        to={[-1.3, 0, -200]}
                        at={[0.2 + i * 0.09, 0.65 + i * 0.09, 1.2 + i * 0.05, 1.6 + i * 0.05]}
                      >
                        <i style={{ background: color }} />
                      </Fly>
                    ))}
                  </div>
                </Scene>
              </section>
            </>
          )}
          <section className={alive ? "night lit" : "night"}>
            {!alive && (
              <Scene>
                <Fly
                  className="scape garden"
                  from={[1.15, 0]}
                  at={[0, 0.55, 0, 0]}
                  drift={0.02}
                />
                <Fly className="lights" from={[1.1, -0.05]} at={[0.1, 0.65, 0, 0]}>
                  <Garland />
                </Fly>
                <Fly
                  className="corner tl"
                  from={[1.6, 0, 40]}
                  at={[0.15, 0.7, 0, 0]}
                  drift={0.03}
                >
                  <i className="sprite vine" aria-hidden />
                </Fly>
              </Scene>
            )}
            <section id="rsvp">
              <Reply
                words={d}
                guest={guest}
                ornament={<Ornament />}
                onDone={confirm}
              />
            </section>
          </section>
          <div className="view" aria-hidden="true" />
          <footer>
            <small>{d.love}</small>
            <div className="signature">{names}</div>
            {movie.show === "end" && (
              <div className="encore">
                {!done && (
                  <button type="button" className="play gold" onClick={answer}>
                    <span>{d.answer}</span>
                  </button>
                )}
                <Reel sign="again" onClick={movie.start}>
                  {d.again}
                </Reel>
              </div>
            )}
          </footer>
        </main>
      {!light && !alive && <Traveller />}
    </>
  );
}
