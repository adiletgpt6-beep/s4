"use client";
import { Garland, Journey, Starlight, Petals } from "./Garden";
import Keepsakes from "./Keepsakes";
import { useFilm } from "./useFilm";
import { useCallback, useMemo } from "react";
import Wreath from "./Wreath";
import { useEffect, useRef, useState } from "react";
import { wedding, languages, type Lang } from "../config";
import { calendarWords, dictionary } from "../text";
import Music from "./Music";
import { Overture, Terrace } from "./Opening";
import Burst from "./Burst";
import Demo, { useDemo } from "./Demo";
import { Curtain, Reel, Remote, useMovie } from "./Movie";
import Reply from "./Reply";
import { ease, glide } from "./glide";
import { keepScreen } from "./screen";
import { calendarLink } from "../lib/event";
import { SITE_LANGUAGE } from "../config/invitation-site";
import { filmLevel, lean, measureNet, net, phone, watchFrames } from "../lib/device";
import { address } from "../lib/guest";
import { special } from "../lib/letters";
import { readInvitationSettings, trackInvitation } from "../lib/invitation-replies";
import Tale from "./Tale";
import Tongue, { Hand } from "./Tongue";
import { tale } from "../tale";
import { useLeft, Valley, Voyage } from "./Voyage";
import { pictures } from "../lib/program";
import { Fly, Medallion, Scene, Scroll, Sky, Swing, Traveller } from "./World";

const reels = ["/light.mp4?v=3", "/medium.mp4?v=3", "/high.mp4?v=2"];
const reel = (level: number) => reels[level - 1];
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
export default function Invitation() {
  const [lang, change] = useState<Lang>(SITE_LANGUAGE ?? "ky"),
    [guest, personalize] = useState(""),
    [stage, show] = useState("cover");
  const run = useRef(0);
  const [done, confirm] = useState(false);
  // A weak phone: fewer sparks, no 3D. Decided once, before the scenes appear.
  const [light, setLight] = useState(false);
  const failed = useRef(false);
  // The second half is a flight through a valley in 3D where the phone can take it.
  const [alive, wake] = useState(false);
  // Set in the client admin: order of languages, own invitation text, greetings.
  const [order, arrange] = useState(Object.keys(languages) as Lang[]),
    [texts, rewrite] = useState<Partial<Record<Lang, unknown>>>({}),
    [greetings, greet] = useState<Partial<Record<Lang, string>>>({});
  const picked = useRef(false);
  const video = useRef<HTMLVideoElement>(null);
  const chapters = useMemo(() => tale(lang), [lang]);
  const d = dictionary(lang),
    names = (
      ["uz", "tr", "en"].includes(lang) ? wedding.latin : wedding.names
    ).join(" & ");
  const venue = ["uz", "tr", "en"].includes(lang)
    ? wedding.venueLatin
    : wedding.venue;
  // A personal link greets its guest on the envelope, the first scene and the letter.
  const dear = useMemo(() => address(guest, lang, greetings[lang]), [guest, lang, greetings]);
  const greeting = dear && (
    <span className={dear.text.length > 46 ? "guest long" : "guest"}>{dear.text}</span>
  );
  const open = stage === "details",
    cover = stage === "cover";
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    const guest = p.get("guest")?.trim().slice(0, 120) || "";
    personalize(guest);
    greet(
      Object.fromEntries(
        Object.keys(languages).flatMap((code) => {
          const text = p.get("guest_greet_" + code)?.trim();
          return text && text.length <= 160 && !/[<>\p{Cc}\p{Cf}]/u.test(text)
            ? [[code, text]]
            : [];
        }),
      ),
    );
    let l = p.get("lang");
    try {
      l ||= localStorage.getItem("s4-lang");
    } catch {}
    if (l && Object.hasOwn(languages, l)) {
      picked.current = true;
      change(l as Lang);
    }
    trackInvitation("view");
    const controller = new AbortController();
    readInvitationSettings(controller.signal)
      .then((settings) => {
        if (controller.signal.aborted || !settings) return;
        if (settings.invitationText) rewrite(settings.invitationText);
        const all = Object.keys(languages) as Lang[],
          wanted = settings.languages;
        if (
          !Array.isArray(wanted) ||
          wanted.length !== all.length ||
          !all.every((code) => wanted.includes(code))
        )
          return;
        arrange(wanted);
        if (!picked.current && !SITE_LANGUAGE) change(wanted[0]);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = names + " · " + d.title;
  }, [lang, names, d.title]);
  useEffect(() => {
    // Have the film waiting behind the seal, so a tap moves the picture at once.
    if (stage !== "cover") return;
    let gone = false;
    void measureNet().then(() => {
      const el = video.current;
      if (gone || !el || el.getAttribute("src")) return;
      choosePictures();
      el.preload = "auto";
      el.src = reel(filmLevel());
    });
    return () => {
      gone = true;
    };
  }, [stage]);
  useEffect(watchFrames, []);
  useEffect(() => {
    if (stage !== "film") return;
    const el = video.current!;
    let last = -1,
      stalled = 0;
    const id = setInterval(() => {
      stalled = el.currentTime === last ? stalled + 1 : 0;
      last = el.currentTime;
      if (document.hidden) return;
      // The network got worse: go on from the same moment with the smallest film.
      if (stalled === 3 && el.getAttribute("src") !== reel(1)) {
        const at = el.currentTime,
          attempt = ++run.current;
        el.src = reel(1);
        el.currentTime = at;
        last = at;
        stalled = 0;
        el.play().catch(() => {
          if (attempt === run.current) fail();
        });
      } else if (stalled >= 7) fail();
    }, 1000);
    return () => clearInterval(id);
  }, [stage]);
  const finish = useCallback(() => {
    run.current++;
    video.current?.pause();
    show("details");
  }, []);
  useEffect(keepScreen, []);
  const demo = useDemo();
  const movie = useMovie(open);
  const veil = useRef<HTMLDivElement>(null);
  useFilm(video, stage, finish);
  useEffect(() => {
    // Skipping the film goes straight to the song.
    if (stage === "details") window.dispatchEvent(new Event("s4-inside"));
  }, [stage]);
  function fail() {
    run.current++;
    video.current?.pause();
    // The next try uses the smallest film.
    failed.current = true;
    show("error");
  }
  function choosePictures() {
    // Decided once, so that no picture is fetched in two sizes.
    document.documentElement.dataset.pictures ??= lean() ? "lean" : "full";
  }
  function begin() {
    const el = video.current!;
    const attempt = ++run.current;
    el.style.visibility = "visible";
    el.muted = true;
    el.playsInline = true;
    setLight(phone() === 1);
    choosePictures();
    // Keep what the cover has already loaded.
    if (failed.current) el.src = reel(1);
    else if (!el.getAttribute("src") || el.error) el.src = reel(filmLevel());
    show("film");
    el.play().catch(() => {
      if (attempt === run.current) fail();
    });
  }
  useEffect(() => {
    if (!open) return;
    // Far scenes fetch their pictures one after another, on a slow network more slowly;
    // whichever the guest comes close to goes first.
    const scenes = [...document.querySelectorAll("main > section, footer")];
    const ready = (el?: Element) => el?.classList.add("due");
    ready(scenes[0]);
    const began = performance.now();
    const id = setInterval(
      () => {
        const next = scenes.find((el) => !el.classList.contains("due"));
        // The flight through the valley may soon take the place of these scenes.
        if (next?.matches(".countdown") && performance.now() - began < 15000 && document.querySelector(".valley[data-wait]")) return;
        if (next) ready(next);
        else clearInterval(id);
      },
      net() === 1 ? 2600 : 900,
    );
    const close = window.IntersectionObserver
      ? new IntersectionObserver(
          (entries) => entries.forEach((e) => e.isIntersecting && ready(e.target)),
          { rootMargin: "250% 0px" },
        )
      : undefined;
    scenes.forEach((el) => (close ? close.observe(el) : ready(el)));
    return () => {
      clearInterval(id);
      close?.disconnect();
    };
  }, [open, alive]);
  useEffect(() => {
    if (!open) return;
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
  }, [open, alive]);
  function switchLanguage(l: Lang) {
    const anchor = Array.from(document.querySelectorAll("section")).find(
      (x) => x.getBoundingClientRect().bottom > innerHeight * 0.35,
    );
    const y = anchor?.getBoundingClientRect().top || 0;
    picked.current = true;
    change(l);
    try {
      localStorage.setItem("s4-lang", l);
    } catch {}
    requestAnimationFrame(() => {
      if (anchor) window.scrollBy(0, anchor.getBoundingClientRect().top - y);
      // The new words surface softly instead of snapping in.
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      let n = 0;
      document
        .querySelectorAll<HTMLElement>(
          ".coverText,.words,h2,h3,main p,main .btn,.card small,.clock small,label,footer p",
        )
        .forEach((el) => {
          const box = el.getBoundingClientRect();
          if (box.bottom < 0 || box.top > innerHeight) return;
          el.animate(
            [
              { opacity: 0, filter: "blur(7px)" },
              { opacity: 1, filter: "blur(0)" },
            ],
            { duration: 620, delay: 45 * n++, easing: "ease-out", fill: "backwards" },
          );
        });
    });
  }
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
  function answer() {
    const form = document.querySelector("#rsvp")!;
    // Show the whole card below the header where it fits.
    glide(() => {
      const box = form.getBoundingClientRect();
      return scrollY + box.top - Math.max(76, (innerHeight - box.height) / 2);
    }, veil.current!);
  }
  const [year, month, day] = wedding.date.slice(0, 10).split("-").map(Number);
  const first = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const calendar = calendarLink(lang, open ? navigator.userAgent : "");
  return (
    <div
      className={["sheet", light && "light", demo && "on-demo", special(names) && "plainly", alive && "flying"].filter(Boolean).join(" ")}
      data-movie={movie.show || undefined}
    >
      {demo && (cover || open) && <Demo words={d} lang={lang} />}
      {open && <Starlight light={light} celebrate={done} />}
      <Burst video={video} stage={stage} />
      <div className="veil-night" ref={veil} aria-hidden />
      <header>
        <Tongue lang={lang} order={order} onPick={switchLanguage} />
        {open && (
          <a
            href="#rsvp"
            onClick={(e) => {
              e.preventDefault();
              answer();
            }}
          >
            {d.reply}
          </a>
        )}
        <Remote movie={movie} words={d} />
        <Music label={d.sound} />
      </header>
      {open && <Curtain movie={movie} words={d} />}

      <div className={"intro " + stage}>
        <video
          ref={video}
          poster="/seal.webp"
          playsInline
          muted
          preload="none"
          onEnded={finish}
          onPlaying={(e) => {
            if (stage === "film")
              window.dispatchEvent(
                new CustomEvent("s4-film", { detail: e.currentTarget.currentTime }),
              );
          }}
          onError={() => {
            if (cover) return;
            if (!open) fail();
            else if (video.current) video.current.style.visibility = "hidden";
          }}
        />
        {!open && stage !== "error" && <Overture leaving={!cover} />}
        {/* The terrace is fetched while the seal opens, so it appears complete. */}
        {stage === "film" && <i className="ahead" aria-hidden />}
        {cover && (
          <>
            <button
              className="seal"
              aria-label={[dear?.text, d.title, names, d.tap].filter(Boolean).join(". ")}
              onClick={() => {
                window.dispatchEvent(new Event("s4-open"));
                trackInvitation("open");
                begin();
              }}
            >
              <span className="coverText">
                {greeting}
                <small>{d.title}</small>
                <strong>{names}</strong>
              </span>
              <span className="pulse">
                <i />
              </span>
              <span className="press" />
              <Hand />
            </button>
          </>
        )}
        {stage === "film" && (
          <button className="skip" onClick={finish}>
            {d.skip}
          </button>
        )}
        {stage === "error" && (
          <div className="issue">
            <p role="alert">{d.error}</p>
            <button className="btn" onClick={begin}>
              {d.retry}
            </button>
            <button className="btn" onClick={finish}>
              {d.skip}
            </button>
          </div>
        )}
      </div>
      {open && <div className="gleam" aria-hidden />}
      {open && <Sky light={light} alive={alive} />}
      {open && !light && (
        <Valley
          alive={alive}
          onReady={wake}
          words={{ venue, hello: d.welcome, names: ["uz", "tr", "en"].includes(lang) ? wedding.latin : wedding.names }}
        />
      )}
      {open && (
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
              <h2 className={dear && dear.text.length > 46 ? "long" : undefined}>{dear?.text ?? d.hello}</h2>
              <p>{typeof texts[lang] === "string" && texts[lang] ? (texts[lang] as string) : dear?.one ? d.inviteOne : d.invite}</p>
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
      )}
      {open && !light && !alive && <Traveller />}
    </div>
  );
}
