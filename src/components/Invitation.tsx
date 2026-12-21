"use client";
import { Garland, Journey, Starlight, Petals } from "./Garden";
import Keepsakes from "./Keepsakes";
import { useFilm } from "./useFilm";
import { useCallback } from "react";
import Wreath from "./Wreath";
import { useEffect, useRef, useState } from "react";
import { wedding, languages, type Lang } from "../config";
import { dictionary } from "../text";
import Music from "./Music";

const qualities = ["auto", "light", "medium", "high"];
function plan() {
  const n = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData: boolean; effectiveType: string };
  };
  if (
    n.connection?.saveData ||
    /2g/.test(n.connection?.effectiveType || "") ||
    (n.deviceMemory ?? 6) <= 2 ||
    n.hardwareConcurrency <= 2
  )
    return "light";
  return n.connection?.effectiveType === "3g" ||
    (n.deviceMemory ?? 6) <= 4 ||
    n.hardwareConcurrency <= 4
    ? "medium"
    : "high";
}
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
const stamp = (d: Date) =>
  d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
function Countdown({ units }: { units: string }) {
  const [seconds, set] = useState(0);
  useEffect(() => {
    const tick = () =>
      set(Math.max(0, Math.floor((+date - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="clock">
      {units.split("|").map((u, i) => (
        <div key={u}>
          {pad(
            Math.floor(seconds / [86400, 3600, 60, 1][i]) %
              [100000, 24, 60, 60][i],
          )}
          <small>{u}</small>
        </div>
      ))}
    </div>
  );
}
export default function Invitation() {
  const [lang, change] = useState<Lang>("ky"),
    [guest, personalize] = useState(""),
    [stage, show] = useState("cover"),
    [quality, choose] = useState("auto");
  const run = useRef(0);
  const [name, setName] = useState(""),
    [reply, respond] = useState(""),
    [count, setCount] = useState(1),
    [done, confirm] = useState(false);
  const [light, setLight] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const d = dictionary(lang),
    names = (
      ["uz", "tr", "en"].includes(lang) ? wedding.latin : wedding.names
    ).join(" & ");
  const open = stage === "details",
    cover = stage === "cover";
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    const guest = p.get("guest")?.trim().slice(0, 80) || "";
    personalize(guest);
    setName(guest);
    let l = p.get("lang");
    try {
      l ||= localStorage.getItem("s4-lang");
    } catch {}
    if (l && Object.hasOwn(languages, l)) change(l as Lang);
    try {
      const preference = p.get("quality") || localStorage.getItem("s4-quality");
      if (preference && qualities.includes(preference)) choose(preference);
    } catch {}
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = names + " · " + d.title;
  }, [lang, names, d.title]);
  useEffect(() => {
    if (stage !== "film") return;
    const el = video.current!;
    let last = -1,
      stalled = 0;
    const id = setInterval(() => {
      stalled = el.currentTime === last ? stalled + 1 : 0;
      last = el.currentTime;
      if (!document.hidden && stalled >= 7) fail();
    }, 1000);
    return () => clearInterval(id);
  }, [stage]);
  const finish = useCallback(() => {
    run.current++;
    video.current?.pause();
    show("details");
  }, []);
  useFilm(video, stage, finish);
  function fail() {
    run.current++;
    video.current?.pause();
    show("error");
  }
  function begin() {
    const el = video.current!;
    const attempt = ++run.current;
    el.style.visibility = "visible";
    el.muted = true;
    el.playsInline = true;
    const level = quality === "auto" ? plan() : quality;
    setLight(level === "light");
    el.src = "/" + level + ".mp4?v=2";
    show("film");
    el.play().catch(() => {
      if (attempt === run.current) fail();
    });
  }
  const chooser = (
    <label className="choose">
      {d.level}
      <select
        className="quality"
        aria-label={d.level}
        value={quality}
        onChange={(e) => {
          choose(e.target.value);
          try {
            localStorage.setItem("s4-quality", e.target.value);
          } catch {}
        }}
      >
        {[d.auto, ...d.quality.split("|")].map((label, i) => (
          <option key={i} value={qualities[i]}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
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
  }, [open]);
  function switchLanguage(l: Lang) {
    const anchor = Array.from(document.querySelectorAll("section")).find(
      (x) => x.getBoundingClientRect().bottom > innerHeight * 0.35,
    );
    const y = anchor?.getBoundingClientRect().top || 0;
    change(l);
    try {
      localStorage.setItem("s4-lang", l);
    } catch {}
    if (anchor)
      requestAnimationFrame(() =>
        window.scrollBy(0, anchor.getBoundingClientRect().top - y),
      );
  }
  const fmt = (options: Intl.DateTimeFormatOptions, dt = date) =>
    dt.toLocaleDateString(lang, { ...options, timeZone: tz });
  const [year, month, day] = wedding.date.slice(0, 10).split("-").map(Number);
  const first = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const calendar =
    "https://calendar.google.com/calendar/render?" +
    new URLSearchParams({
      action: "TEMPLATE",
      text: names,
      dates: stamp(date) + "/" + stamp(new Date(+date + 5 * 3600000)),
      location: wedding.venue + ", " + d.address,
    });
  return (
    <div className={light ? "sheet light" : "sheet"}>
      {open && <Starlight light={light} celebrate={done} />}
      <header>
        {stage !== "film" ? (
          <label className="lang">
            {lang.toUpperCase()} ﹀
            <select
              aria-label="Language"
              value={lang}
              onChange={(e) => switchLanguage(e.target.value as Lang)}
            >
              {Object.entries(languages).map(([code, title]) => (
                <option key={code} value={code}>
                  {title}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <button onClick={finish}>{d.skip} ›</button>
        )}
        {open && <a href="#rsvp">{d.reply}</a>}
        <Music label={d.sound} />
      </header>

      <div className={"intro " + stage}>
        <video
          ref={video}
          poster="/seal.webp"
          playsInline
          muted
          preload="none"
          onEnded={finish}
          onError={() => {
            if (!open) fail();
            else if (video.current) video.current.style.visibility = "hidden";
          }}
        />
        {cover && (
          <>
            <button className="seal" onClick={begin}>
              <span className="coverText">
                <small>{d.title}</small>
                <strong>{names}</strong>
                {guest && <span className="guest">{guest}</span>}
              </span>
              <span className="pulse">
                <i />
              </span>
              <span className="hint">{d.tap}</span>
            </button>
            {chooser}
          </>
        )}
        {stage === "error" && (
          <div className="issue">
            <p role="alert">{d.error}</p>
            {chooser}
            <button className="btn" onClick={begin}>
              {d.retry}
            </button>
            <button className="btn" onClick={finish}>
              {d.skip}
            </button>
          </div>
        )}
      </div>
      {open && (
        <main>
          {!light && <Keepsakes />}
          <section className="hero">
            <div className="horizon" aria-hidden />
            <div className="sprite vine left" aria-hidden />
            <div className="sprite vine right" aria-hidden />
            <Petals />
            <div className="flight" aria-hidden>
              <div className="sprite butterfly" />
            </div>
            <small>{d.title}</small>
            <h1>
              {names.split(" & ")[0]}
              <em>&amp;</em>
              {names.split(" & ")[1]}
            </h1>
            <div className="date">
              {pad(day)} · {pad(month)} · {year}
            </div>
            <a href="#cinema-entry" aria-label={d.title}>
              ⌄
            </a>
          </section>
          <div className="view" aria-hidden="true" id="cinema-entry" />
          <section className="jewel rings">
            <small>{d.rings}</small>
            <div className="orbit" data-object="rings" />
            <div className="engraving">{names}</div>
            <button className="spin">{d.spin} ↻</button>
          </section>
          <section className="countdown" id="invite">
            <div className="wreath">
              <Wreath />
              <h3>{d.left}</h3>
              <Countdown units={d.units} />
            </div>
          </section>
          <section className="story">
            <small>{d.story}</small>
            <div className="picture">
              <button
                onClick={() => {
                  window.scrollTo(0, 0);

                  begin();
                }}
              >
                {d.retry} ↻
              </button>
            </div>
            <article>
              <Ornament />
              <h2>{guest ? guest + "!" : d.hello}</h2>
              <p>{d.invite}</p>
              <div className="signature">{names}</div>
            </article>
          </section>
          <section className="calendar">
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
            <a className="btn" href={calendar} target="_blank" rel="noreferrer">
              {d.save} ↗
            </a>
          </section>
          <section className="program">
            <article>
              <Ornament />
              <h2>{d.plan}</h2>
              <ol>
                {d.events.split("|").map((x, i) => (
                  <li key={x}>
                    <time>{wedding.schedule[i]}</time>
                    <span>{x}</span>
                  </li>
                ))}
              </ol>
            </article>
          </section>
          <div className="view" aria-hidden="true" />
          <section className="venue">
            <Journey venue={wedding.venue} />
            <article>
              <small>{d.place}</small>
              <h2>{wedding.venue}</h2>
              <p>{d.address}</p>
              <a
                className="btn"
                href={wedding.map}
                target="_blank"
                rel="noreferrer"
              >
                {d.map} ↗
              </a>
            </article>
          </section>
          <section className="dress">
            <Garland />
            <h2>{d.dress}</h2>
            <p>{d.palette}</p>
            <div className="colors">
              {wedding.colors.map((color) => (
                <i key={color} style={{ background: color }} />
              ))}
            </div>
          </section>
          <div className="view" aria-hidden="true" />
          <section className="jewel bloom">
            <small>{d.love}</small>
            <div className="orbit" data-object="rose" />
            <button className="spin">{d.bloom} ✧</button>
          </section>
          <section className="night">
            <Garland />
            <section id="rsvp">
              <article className={done ? "sent" : ""}>
                {done && <div className="sprite dove" aria-hidden />}
                <Ornament />
                <h2>{done ? d.thanks : d.question}</h2>
                {done ? (
                  <>
                    <p>
                      {name} · {reply === "yes" ? d.yes + " × " + count : d.no}
                    </p>
                    <button className="btn" onClick={() => confirm(false)}>
                      {d.edit}
                    </button>
                  </>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (name.trim()) {
                        confirm(true);
                        requestAnimationFrame(() => {
                          const box = document.getElementById("rsvp")!;
                          window.scrollTo({
                            top:
                              window.scrollY +
                              box.getBoundingClientRect().top -
                              innerHeight * 0.34,
                            behavior: matchMedia(
                              "(prefers-reduced-motion: reduce)",
                            ).matches
                              ? "instant"
                              : "smooth",
                          });
                        });
                      }
                    }}
                  >
                    <input
                      required
                      maxLength={80}
                      pattern={String.raw`.*\S.*`}
                      aria-label={d.name}
                      placeholder={d.name}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                    {["yes", "no"].map((key) => (
                      <label key={key}>
                        <input
                          type="radio"
                          name="reply"
                          required
                          checked={reply === key}
                          onChange={() => respond(key)}
                        />
                        {key === "yes" ? d.yes : d.no}
                      </label>
                    ))}
                    {reply === "yes" && (
                      <div className="counter">
                        {d.count}
                        <button
                          type="button"
                          disabled={count <= 1}
                          onClick={() => setCount(count - 1)}
                        >
                          −
                        </button>
                        {count}
                        <button
                          type="button"
                          disabled={count >= 20}
                          onClick={() => setCount(count + 1)}
                        >
                          +
                        </button>
                      </div>
                    )}
                    <button className="btn">{d.reply}</button>
                  </form>
                )}
                <div className="demo">{d.demo}</div>
              </article>
            </section>
          </section>
          <footer>
            <small>{d.love}</small>
            <div className="signature">{names}</div>
            <button
              className="again"
              onClick={() => {
                window.scrollTo(0, 0);
                video.current?.removeAttribute("src");
                video.current?.load();
                show("cover");
              }}
            >
              {d.retry} ↻
            </button>
          </footer>
        </main>
      )}
    </div>
  );
}
