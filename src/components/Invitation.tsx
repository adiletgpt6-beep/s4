"use client";
import { Activity, useCallback, useEffect, useRef, useState } from "react";
import { languages, type Lang } from "../config";
import { SITE_LANGUAGE } from "../config/invitation-site";
import { phone, watchFrames } from "../lib/device";
import type { address } from "../lib/guest";
import { readInvitationSettings, trackInvitation } from "../lib/invitation-replies";
import { couple, special } from "../lib/letters";
import { choosePictures, inside, stock, terrace } from "../lib/supplies";
import { dictionary } from "../text";
import Burst from "./Burst";
import Demo, { useDemo } from "./Demo";
import { glide } from "./glide";
import type Behind from "./Inside";
import Music from "./Music";
import { Overture } from "./Opening";
import { keepScreen } from "./screen";
import Tongue, { Hand } from "./Tongue";
import { START, useOpening } from "./useOpening";

const wait = (ms: number) => new Promise((next) => setTimeout(next, ms));
export default function Invitation({
  quiet,
}: {
  /** The owner looks at it: visits are not counted. */
  quiet?: boolean;
}) {
  const [lang, change] = useState<Lang>(SITE_LANGUAGE ?? "ky"),
    [guest, personalize] = useState(""),
    [stage, show] = useState("cover");
  const run = useRef(0);
  // A weak phone: fewer sparks, no 3D. Decided once, before the scenes appear.
  const [light, setLight] = useState(false);
  // The seal was broken before the program was there: the film plays already.
  const [rushed, rush] = useState(false);
  const failed = useRef(false);
  // The second half is a flight through a valley in 3D where the phone can take it.
  const [alive, wake] = useState(false);
  // Set in the client admin: order of languages, own invitation text, greetings.
  const [order, arrange] = useState(Object.keys(languages) as Lang[]),
    [texts, rewrite] = useState<Partial<Record<Lang, unknown>>>({}),
    [greetings, greet] = useState<Partial<Record<Lang, string>>>({});
  const picked = useRef(false);
  const video = useRef<HTMLVideoElement>(null);
  const d = dictionary(lang),
    names = couple(lang).join(" & ");
  // A personal link greets its guest on the envelope, the first scene and the letter.
  const [dear, call] = useState<ReturnType<typeof address>>(null);
  useEffect(() => {
    // The rules of six languages for names are fetched only for guests who are named.
    if (!guest && !greetings[lang]) return call(null);
    if (greetings[lang]) call((was) => ({ one: false, ...was, text: greetings[lang]! }));
    let gone = false;
    void import("../lib/guest").then(({ address }) => gone || call(address(guest, lang, greetings[lang])));
    return () => {
      gone = true;
    };
  }, [guest, lang, greetings]);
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
    if (l && Object.keys(languages).includes(l)) {
      picked.current = true;
      change(l as Lang);
    }
    if (!quiet) trackInvitation("view");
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
  }, [quiet]);
  useEffect(() => {
    document.documentElement.lang = lang;
    // Next writes its printed title once more when it wakes up: the guest's own is put back.
    const title = names + " · " + d.title,
      keep = () => void (document.title !== title && (document.title = title)),
      watch = new MutationObserver(keep);
    keep();
    watch.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => watch.disconnect();
  }, [lang, names, d.title]);
  useEffect(() => {
    // The first moments have passed without the program (src/lib/early.ts), now it takes over.
    const early = window.s4!,
      { wish } = early;
    early.ready = true;
    void stock();
    if (wish)
      setTimeout(() => {
        delete wish.dataset.wish;
        wish.click();
      });
    if (!early.tapped) return;
    rush(true);
    breakSeal();
    // From here on Burst draws the golden light.
    setTimeout(() => delete document.documentElement.dataset.light, 120);
    const el = video.current!;
    if (!el.paused && el.currentTime) window.dispatchEvent(new CustomEvent("s4-film", { detail: el.currentTime }));
  }, []);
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
      if (last >= START) {
        // The film is over and the first scene does not come.
        if (stalled >= 15) fail();
      } else if (stalled === 3 && window.s4!.film > 1) {
        // The network got worse: go on from the same moment with the smallest film.
        roll(true);
        el.currentTime = last;
        stalled = 0;
      } else if (stalled >= 7) fail();
    }, 1000);
    return () => clearInterval(id);
  }, [stage]);
  const finish = useCallback(() => {
    run.current++;
    video.current?.pause();
    show("details");
  }, []);
  // Everything behind the seal is a program of its own.
  const [Inside, enter] = useState<typeof Behind>();
  useEffect(() => {
    void inside.coming.then((part) => enter(() => part.default));
  }, []);
  // The first scene opens complete, but a very slow network does not hold it up for ever.
  const arrive = useCallback(() => {
    const attempt = ++run.current;
    void Promise.all([inside.sure(), Promise.race([terrace.sure(), wait(2500)])]).then(() => {
      if (attempt === run.current) finish();
    });
  }, [finish]);
  useEffect(() => {
    // The guest has skipped the film and may be faster than the network.
    if (open) void inside.sure();
  }, [open]);
  useEffect(keepScreen, []);
  useEffect(() => {
    if (cover || open || !Inside) return;
    // The page behind the film is also laid out in advance (.behind keeps it out of sight). This is
    // the longest work of all, and a weak phone would stumble over it when the first scene opens.
    const id = setInterval(() => {
      const page = document.querySelector("main");
      if (!page) return;
      clearInterval(id);
      page.style.setProperty("display", "block", "important");
    }, 150);
    return () => clearInterval(id);
  }, [cover, open, Inside]);
  /** The first scene can be seen and used. */
  const here = open && !!Inside;
  const demo = useDemo();
  const veil = useRef<HTMLDivElement>(null);
  // The film's button stands in the header, but it belongs to the second program.
  const [header, place] = useState<HTMLElement | null>(null);
  useOpening(video, stage === "film", arrive);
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
  function roll(again?: boolean) {
    const attempt = ++run.current;
    window.s4!.roll(again).catch(() => {
      if (attempt === run.current) fail();
    });
  }
  function begin() {
    setLight(phone() === 1);
    choosePictures();
    show("film");
    // It may have been watched to the end before the program was there.
    if (video.current!.currentTime < START) roll(failed.current);
  }
  function breakSeal() {
    window.dispatchEvent(new Event("s4-open"));
    if (!quiet) trackInvitation("open");
    begin();
  }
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
  function answer() {
    const form = document.querySelector("#rsvp")!;
    // Show the whole card below the header where it fits.
    glide(() => {
      const box = form.getBoundingClientRect();
      return scrollY + box.top - Math.max(76, (innerHeight - box.height) / 2);
    }, veil.current!);
  }
  return (
    <div
      className={["sheet", light && "light", demo && "on-demo", special(names) && "plainly", alive && "flying", !open && "behind"]
        .filter(Boolean)
        .join(" ")}
    >
      {demo && (cover || here) && <Demo words={d} lang={lang} />}
      <Burst video={video} stage={stage} />
      <div className="veil-night" ref={veil} aria-hidden />
      <header ref={place}>
        <Tongue lang={lang} order={order} onPick={switchLanguage} />
        {here && (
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
        <Music label={d.sound} />
      </header>

      <div className={"intro " + stage}>
        <video
          ref={video}
          playsInline
          muted
          preload="none"
          suppressHydrationWarning
          onEnded={() => stage === "film" && arrive()}
          onPlaying={(e) => {
            if (stage === "film")
              window.dispatchEvent(
                new CustomEvent("s4-film", { detail: e.currentTarget.currentTime }),
              );
          }}
          onError={(e) => {
            // The story looks after its own film (useStory).
            if (stage !== "film") return;
            // This phone cannot play from memory: take it straight from the network.
            if (e.currentTarget.src.startsWith("blob:")) roll();
            else fail();
          }}
        />
        {!open && stage !== "error" && !rushed && <Overture leaving={!cover} />}
        {cover && (
          <>
            <button
              className="seal"
              aria-label={[dear?.text, d.title, names, d.tap].filter(Boolean).join(". ")}
              onClick={breakSeal}
            >
              {/* Before the program is there, early.ts puts in the words of the guest's language. */}
              <span className="coverText">
                <span className={dear && dear.text.length > 46 ? "guest long" : "guest"} suppressHydrationWarning>
                  {dear?.text ?? ""}
                </span>
                <small suppressHydrationWarning>{d.title}</small>
                <strong suppressHydrationWarning>{names}</strong>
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
      {open && !here && <i className="coming" aria-hidden />}
      {/* While the opening plays, everything behind it is prepared unseen, so that nothing stumbles later. */}
      {!cover && Inside && (
        <Activity mode={open ? "visible" : "hidden"}>
          <Inside
            lang={lang}
            guest={guest}
            dear={dear}
            text={texts[lang]}
            light={light}
            alive={alive}
            wake={wake}
            answer={answer}
            video={video}
            header={header}
          />
        </Activity>
      )}
    </div>
  );
}
