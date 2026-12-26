/**
 * A guest's way through the invitation: every language, a personal link, the calendar,
 * the reply form, the film mode, the link preview, a slow network and the owner's own link.
 * Works for the template and for its copies.
 *
 *   npm run build && npx next start -p 3200
 *   BASE_URL=http://localhost:3200 npm test
 *
 * One part alone: npm test -- files | guests | film | flight | slow | owner
 *
 * The client admin is answered by the test itself: nothing is ever saved there.
 */
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { readFileSync, readdirSync } = require("node:fs");
const { join } = require("node:path");

const BASE = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const SRC = join(__dirname, "..", "src");
const read = (path) => readFileSync(join(SRC, path), "utf8");
const ID = read("config/invitation-site.ts").match(/INVITATION_SITE_ID: string = "([^"]*)"/)[1];
const MASTER = readdirSync(join(SRC, "app")).find((name) => name.startsWith("master-"));
const LANGUAGE = read("config/invitation-site.ts").match(/SITE_LANGUAGE: Lang \| null = (?:"(\w+)"|null)/)[1] || "ky";
const config = read("config.ts");
const pair = (key) => JSON.parse(config.match(new RegExp(key + ": (\\[[^\\]]*\\])"))[1]);
// The same words in every language, in the order of text.ts.
const word = (key, lang) =>
  JSON.parse(read("text.ts").match(new RegExp(`\\n  ${key}: (\\[[^\\]]*\\])`))[1].replace(/,(\s*\])$/, "$1"))[
    ["ky", "ru", "kk", "uz", "tr", "en"].indexOf(lang)
  ];
// The timetable of the flight (src/valley/plan.ts).
const PLAN = ((text) => ({
  stops: ((from, step) => [0, 1, 2, 3, 4].map((k) => from + k * step))(...text.match(/\[([\d.]+) \+ k \* ([\d.]+)/).slice(1).map(Number)),
  house: Number(text.match(/house: \[([\d.]+)/)[1]),
  silk: Number(text.match(/silk: \[([\d.]+)/)[1]),
  end: Number(text.match(/end: ([\d.]+)/)[1]),
}))(read("valley/plan.ts"));
// Which points of the programme are told at which stop (src/lib/program.ts).
const TOLD = pair("scenes")
  .map((scene) => ["guests", "arch", "table", "stage", "cake"].indexOf(scene))
  .reduce((stops, stop, i) => [...stops, Math.max(stops[i - 1] ?? 0, stop)], []);
const VENUE = [/venue: "([^"]+)"/, /venueLatin: "([^"]+)"/].map((key) => config.match(key)[1]);
// The couple of every language: a row of names each.
const NAMES = Object.fromEntries(["ky", "ru", "kk", "uz", "tr", "en"].map((lang) => [lang, pair(lang)])),
  START = new Date(config.match(/date: "([^"]+)"/)[1]);
const STAMP = START.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
const CASES = [
  ["ky", 320, 640, "android"],
  ["ru", 360, 740, "huawei"],
  ["kk", 375, 667, "iphone"],
  ["uz", 390, 844, "windows"],
  ["tr", 430, 932, "macChrome"],
  ["en", 768, 1024, "macSafari"],
];
// Devices with a calendar of their own take the file, all others go to Google's.
const chrome = (system, more = "") => `Mozilla/5.0 (${system}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 ${more}Safari/537.36`;
const DEVICES = {
  android: [chrome("Linux; Android 10; K", "Mobile "), false],
  huawei: [chrome("Linux; Android 10; JNY-LX1; HMSCore 6.15.0.312", "HuaweiBrowser/15.0.4.312 Mobile "), true],
  iphone: ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1", true],
  windows: [chrome("Windows NT 10.0; Win64; x64"), false],
  macChrome: [chrome("Macintosh; Intel Mac OS X 10_15_7"), false],
  // An iPad introduces itself in the same way.
  macSafari: ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15", true],
};
const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "Content-Type",
};

async function files() {
  const get = async (path) => {
    const response = await fetch(BASE + path);
    assert.equal(response.status, 200, path);
    return response;
  };
  const meta = await (await get("/sakinah-invitation.json")).json();
  assert.equal(meta.siteId, ID);
  const page = await (await get("/")).text();
  assert.ok(page.includes(`<html lang="${LANGUAGE}"`), "page language");
  // The envelope first, the program when its turn has come (scripts/order.mjs).
  const early = page.indexOf('<script id="early">');
  assert.ok(early > 0 && early < page.indexOf("<style>") && page.includes('type="s4/program"'), "npm run build has put the page in order");
  assert.ok(!/<link rel="(stylesheet|preload)"(?![^>]* disabled)[^>]*\.(css|js)/.test(page), "nothing stands in the way of the envelope");
  assert.ok(!page.includes("master-") && !page.includes("Качество"), "guests are never asked about quality");
  for (const tag of ["og:title", "og:description", "og:image", "twitter:card"]) assert.ok(page.includes(tag), tag);
  const picture = await get("/share.jpg");
  assert.equal(picture.headers.get("content-type"), "image/jpeg");
  assert.ok((await picture.arrayBuffer()).byteLength < 300_000, "link picture is too heavy for messengers");
  for (const name of readdirSync(join(SRC, "app")).filter((name) => name.endsWith(".css")))
    assert.ok(!/container(-type)?:/.test(read("app/" + name)), `${name}: in older browsers a container carries the fixed header and sky away`);
  for (const [lang] of CASES)
    assert.ok((await (await get(`/calendar/${lang}.ics`)).text()).includes("DTSTART:" + STAMP), "calendar " + lang);
  if (ID !== "s4") {
    // A client's site must not keep the sample couple.
    const sample = ["Данияр", "Айпери", "Санжар", "Жанель", "Otabek", "Dilnoza", "Burak", "Ceren"].filter((name) => !Object.values(NAMES).flat().includes(name));
    for (const file of readdirSync(SRC, { recursive: true }))
      if (/\.tsx?$/.test(file))
        for (const name of sample) assert.ok(!read(file).includes(name), `${name} is left in src/${file}`);
  }
}

async function guest(browser, [lang, width, height, device], index) {
  const [userAgent, ownCalendar] = DEVICES[device];
  const context = await browser.newContext({ userAgent, viewport: { width, height }, hasTouch: true, isMobile: width < 600 });
  const page = await context.newPage(),
    errors = [],
    sent = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.route("https://priglasitelnuiadmin.vercel.app/**", (route) => {
    const request = route.request();
    if (request.method() === "GET") return route.fulfill({ status: 404, headers: cors });
    if (request.method() === "POST") sent.push({ site: new URL(request.url()).searchParams.get("site"), ...request.postDataJSON() });
    return route.fulfill({ status: 204, headers: cors });
  });
  await page.goto(`${BASE}/?quality=light&lang=${lang}&guest=${encodeURIComponent("Асан")}`);
  await page.waitForFunction((code) => document.documentElement.lang === code && document.title, lang, { timeout: 8000 });
  // The rules of six languages for names are a file of their own.
  await page.waitForFunction(() => document.querySelector(".coverText .guest").textContent, undefined, { timeout: 8000 });
  const couple = NAMES[lang];
  assert.equal(await page.locator(".coverText strong").innerText(), couple.join(" & "));
  assert.ok(/Асан|Asan/.test(await page.locator(".coverText .guest").innerText()), "greeting");
  assert.equal(await page.locator(".demo").count(), ID === "s4" ? 1 : 0, "catalogue buttons");
  await page.waitForTimeout(400);
  await page.locator(".seal").click();
  await page.locator(".skip").click();
  await page.locator("main").waitFor({ state: "visible" });
  const words = await page.locator("main").innerText();
  assert.ok(!/[{}]|undefined|NaN/.test(words), "unfilled words");
  const calendars = await page.locator(".calendar a").evaluateAll((links) => links.map((link) => link.getAttribute("href")));
  assert.equal(calendars.length, 1, "one calendar button");
  // The first picture of the scene is golden light only, its words come with the next one.
  await page.waitForFunction(() => document.querySelector(".onward .play").innerText, undefined, { timeout: 3000 });
  assert.equal(await page.locator(".onward .play").innerText(), word("movie", lang), "film button");
  if (ownCalendar) assert.equal(calendars[0], `/calendar/${lang}.ics`);
  else {
    const google = new URL(calendars[0]);
    assert.equal(google.host, "calendar.google.com");
    assert.ok(google.searchParams.get("dates").startsWith(STAMP), "date for Google Calendar");
  }
  await page.locator("header a").click();
  // Wait until the page has arrived at the form and stands still.
  await page.waitForFunction(() => {
    const top = Math.round(document.querySelector(".reply").getBoundingClientRect().top);
    window.still = top === window.before && top > 0 && top < innerHeight / 2 ? window.still + 1 : 0;
    window.before = top;
    return window.still > 5;
  }, undefined, { polling: 100, timeout: 15000 });
  // Half of the guests come, half cannot.
  await page.locator(".choice label").nth(index % 2).click();
  // The form keeps the choice in place while it unfolds. No guest presses "send" sooner.
  await page.waitForTimeout(700);
  await page.locator('.reply button[type="submit"], .reply form .btn').first().click();
  await page.locator(".reply [role=status]").waitFor();
  const reply = sent.find((event) => event.event === "reply");
  assert.ok(reply, "reply is sent");
  assert.equal(reply.site, ID);
  assert.equal(reply.attend, index % 2 ? "no" : "yes");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "page is wider than the screen");
  assert.deepEqual(errors, []);
  await context.close();
  return `${lang} ${width}px ${device}`;
}

/** "Watch as a film": the title, a stop by touch, going on, the end. */
async function film(browser, lang, width, height) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true }),
    page = await context.newPage(),
    errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.route("https://priglasitelnuiadmin.vercel.app/**", (route) => route.fulfill({ status: 404, headers: cors }));
  const enter = async () => {
    await page.goto(`${BASE}/?quality=light&lang=${lang}`);
    await page.waitForTimeout(700);
    await page.locator(".seal").click();
    await page.locator(".skip").click();
    await page.locator("main").waitFor({ state: "visible" });
  };
  const show = (state, timeout = 10000) =>
    page.waitForFunction((state) => (document.querySelector(".sheet").dataset.movie ?? "") === state, state, { timeout });
  const place = () => page.evaluate(() => scrollY);
  const travel = (selector, screens) =>
    page.evaluate(
      ([selector, screens]) =>
        scrollTo({ top: document.querySelector(selector).getBoundingClientRect().top + scrollY + screens * innerHeight, behavior: "instant" }),
      [selector, screens],
    );
  await enter();
  // The first scene opens, then the button appears.
  await page.waitForTimeout(3300);
  await page.locator(".onward .play").click();
  await show("dark");
  await page.waitForTimeout(3400);
  const gold = await page.locator(".title .name").allInnerTexts();
  assert.deepEqual(gold, NAMES[lang], "names written in gold");
  const ink = await page.locator(".words h1 > span").evaluateAll((all) => all.map((el) => Math.round(el.getBoundingClientRect().top)));
  assert.deepEqual(
    await page.locator(".title .name").evaluateAll((all) => all.map((el) => Math.round(el.getBoundingClientRect().top))),
    ink,
    "gold lies exactly over the page",
  );
  await show("play");
  await page.waitForTimeout(2500);
  // A touch only stops the film, even where a button is hidden under the finger.
  await page.touchscreen.tap(width * 0.7, 37);
  await show("pause");
  const stopped = await place();
  assert.ok(stopped > 0, "the page moves by itself");
  await page.waitForTimeout(1300);
  assert.equal(await place(), stopped, "a touch must only stop the film");
  await page.locator(".more").click();
  await show("play");
  await page.waitForTimeout(700);
  assert.ok((await place()) > stopped, "the film goes on");
  await page.keyboard.press("Escape");
  await show("pause");
  // It goes on from the place where the guest has left the page.
  await travel(".unroll", 1.3);
  await show("away");
  const left = await place();
  await page.locator(".remote").click();
  await page.waitForTimeout(900);
  assert.ok(Math.abs((await place()) - left) < height * 0.4, "the film goes on from here");
  await page.locator(".remote").click();
  await travel("footer", -0.3);
  await page.waitForTimeout(400);
  await page.locator(".remote").click();
  await show("end", 20000);
  assert.deepEqual(await page.locator(".encore .play").allTextContents(), [word("answer", lang), word("again", lang)]);
  await page.locator(".encore .gold").click();
  await page.waitForFunction(() => {
    const box = document.querySelector(".reply").getBoundingClientRect();
    return box.top > 0 && box.top < innerHeight / 2;
  }, undefined, { timeout: 8000 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await enter();
  assert.equal(await page.locator(".play").count(), 0, "no film for guests who asked for less motion");
  assert.deepEqual(errors, []);
  await context.close();
  return `film ${lang} ${width}px`;
}

/** The flight through the valley: the right words at every stop, the buttons, the answer. */
async function flight(browser, lang, width, height) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, userAgent: DEVICES.iphone[0] }),
    page = await context.newPage(),
    errors = [],
    sent = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.route("https://priglasitelnuiadmin.vercel.app/**", (route) => {
    const request = route.request();
    if (request.method() === "POST") sent.push(request.postDataJSON());
    return route.fulfill({ status: request.method() === "GET" ? 404 : 204, headers: cors });
  });
  await page.goto(`${BASE}/?phone=3&net=3&valley=on&lang=${lang}`);
  await page.waitForTimeout(600);
  await page.locator(".seal").click();
  await page.locator(".skip").click();
  await page.locator(".voyage").waitFor({ state: "attached", timeout: 40000 });
  assert.equal(await page.locator(".countdown, .program, .trip, .dress, .traveller").count(), 0, "painted scenes are gone");
  const seen = () =>
    page.locator(".hoop, .moment").evaluateAll((all) => all.filter((el) => getComputedStyle(el).visibility === "visible" && el.style.opacity > 0.9).map((el) => el.innerText.replace(/\s+/g, " ").trim()));
  const travel = async (m) => {
    await page.evaluate(
      ([m, all]) => {
        const box = document.querySelector(".voyage").getBoundingClientRect();
        scrollTo({ top: box.top + scrollY + (m * box.height) / all, behavior: "instant" });
      },
      [m, PLAN.end + 1],
    );
    await page.waitForTimeout(1300);
    return seen();
  };
  const inside = (words, text) => assert.ok(words.some((w) => w.toLowerCase().includes(text.toLowerCase())), `"${text}" is not on the screen: ${words}`);
  inside(await travel(0.5), word("left", lang));
  inside(await travel(2.2), word("save", lang));
  assert.equal(await page.locator(".voyage .evening a").getAttribute("href"), `/calendar/${lang}.ics`);
  const events = word("events", lang).split("|"),
    times = pair("schedule");
  assert.equal(events.length, times.length, "every point of the programme has a time");
  assert.equal(TOLD.length, times.length, "every point of the programme has a picture");
  for (const stop of new Set([TOLD[0], TOLD[TOLD.length >> 1], TOLD[TOLD.length - 1]])) {
    const words = (await travel(PLAN.stops[stop] + 0.2)).filter((w) => /\d\d:\d\d/.test(w));
    assert.equal(words.length, 1, "one card at a time");
    TOLD.forEach((at, i) => at === stop && inside(words, `${times[i]} ${events[i]}`));
  }
  // The phone is turned and turned back: the same words stay on the screen.
  const before = await seen();
  await page.setViewportSize({ width: height, height: width });
  await page.waitForTimeout(900);
  // The row with all the hours has no room there.
  const turned = await seen();
  assert.ok(turned.length && turned.every((text, i) => before[i].startsWith(text)), `a turned phone keeps its place: ${turned}`);
  await page.setViewportSize({ width, height });
  await page.waitForTimeout(500);
  inside(await travel(PLAN.house + 0.35), ["uz", "tr", "en"].includes(lang) ? VENUE[1] : VENUE[0]);
  const map = page.locator(".voyage .address a");
  assert.equal(await map.getAttribute("href"), config.match(/map: "([^"]+)"/)[1]);
  assert.ok(await map.evaluate((a) => ((b) => a.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)))(a.getBoundingClientRect())), "the map button can be pressed");
  inside(await travel(PLAN.silk + 0.4), word("dress", lang));
  // The answer flies to the moon.
  await page.locator("header a").click();
  await page.waitForTimeout(3500);
  await page.locator(".reply input:not([type=radio])").fill("Асан");
  await page.locator(".choice label").first().click();
  await page.waitForTimeout(700);
  await page.locator(".reply form .btn").click();
  await page.locator(".reply [role=status]").waitFor();
  assert.equal(sent.find((event) => event.event === "reply")?.name, "Асан");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "page is wider than the screen");
  assert.deepEqual(errors, []);
  await context.close();
  return `flight ${lang} ${width}px`;
}

/** The valley cannot be loaded: the painted scenes stay, and nobody notices anything. */
async function grounded(browser) {
  const context = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true }),
    page = await context.newPage(),
    errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.route("https://priglasitelnuiadmin.vercel.app/**", (route) => route.fulfill({ status: 404, headers: cors }));
  let asked = 0;
  await page.route("**/valley/world.bin*", (route) => (asked++, route.fulfill({ status: 503 })));
  await page.goto(`${BASE}/?phone=3&net=3&valley=on&lang=ru`);
  await page.waitForTimeout(600);
  await page.locator(".seal").click();
  await page.locator(".skip").click();
  for (let i = 0; i < 40 && !asked; i++) await page.waitForTimeout(300);
  assert.ok(asked, "the valley is asked for");
  await page.waitForFunction(() => !document.querySelector(".valley[data-wait]"), undefined, { timeout: 8000 });
  assert.equal(await page.locator(".countdown, .program, .dress").count(), 3, "painted scenes stay");
  assert.equal(await page.locator(".voyage").count(), 0);
  assert.deepEqual(errors, []);
  await context.close();
  return "painted scenes when the valley cannot be loaded";
}

/** A slow network: the envelope answers before the program is there, and nothing pushes the page later. */
async function slow(browser) {
  const open = async (late, query) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }),
      page = await context.newPage(),
      errors = [];
    page.on("pageerror", (error) => errors.push(String(error)));
    await page.route("https://priglasitelnuiadmin.vercel.app/**", (route) => route.fulfill({ status: 404, headers: cors }));
    await page.route("**/_next/static/chunks/**", late);
    await page.goto(`${BASE}/?lang=ru&${query}`, { waitUntil: "commit" });
    await page.locator(".seal").waitFor();
    return { context, page, errors };
  };
  const later = async (route) => {
      await new Promise((next) => setTimeout(next, 2500));
      await route.continue();
    },
    ready = (page) => page.evaluate(() => !!window.s4.ready);
  await Promise.all([
    (async () => {
      const { context, page, errors } = await open(later, "phone=1&net=2");
      await page.waitForTimeout(500);
      await page.locator(".seal").click();
      await page.waitForFunction(() => document.querySelector("video").currentTime > 0.1, undefined, { timeout: 2000 });
      assert.equal(await ready(page), false, "the film starts before the program is there");
      await page.locator("main").waitFor({ state: "visible", timeout: 20000 });
      assert.deepEqual(errors, []);
      await context.close();
    })(),
    (async () => {
      const { context, page, errors } = await open(later, "phone=1&net=2");
      await page.waitForTimeout(500);
      await page.locator(".tongue-button").click();
      assert.equal(await ready(page), false);
      await page.locator(".tongue-button[aria-expanded=true]").waitFor({ timeout: 9000 });
      assert.deepEqual(errors, []);
      await context.close();
    })(),
    (async () => {
      // The rings come when the guest is already behind their place.
      let come;
      const word = new Promise((next) => (come = next));
      const { context, page, errors } = await open(async (route) => {
        const answer = await route.fetch(),
          text = await answer.text();
        if (text.includes("engraving") && text.includes("orbit") && !text.includes("cinema-entry")) await word;
        await route.fulfill({ response: answer, body: text });
      }, "phone=2&net=2&valley=off");
      await page.waitForFunction(() => window.s4.ready);
      await page.locator(".seal").click();
      await page.locator(".skip").click();
      await page.locator("main").waitFor({ state: "visible" });
      await page.waitForTimeout(1200);
      const story = () => page.evaluate(() => Math.round(document.querySelector(".story").getBoundingClientRect().top)),
        live = () => page.locator(".jewel.live").count();
      await page.evaluate(() => scrollTo({ top: document.querySelector(".story").getBoundingClientRect().top + scrollY + 200, behavior: "instant" }));
      await page.waitForTimeout(300);
      const place = await story();
      come();
      await page.waitForTimeout(3500);
      assert.equal(await live(), 0, "the rings wait");
      assert.equal(await story(), place, "the page stays where the guest reads");
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
      await page.locator(".jewel.live").waitFor({ timeout: 4000 });
      assert.deepEqual(errors, []);
      await context.close();
    })(),
  ]);
  return "slow network";
}

/** The owner's own link: the same invitation with a choice of quality. */
async function owner(browser) {
  const context = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true }),
    page = await context.newPage(),
    errors = [],
    sent = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.route("https://priglasitelnuiadmin.vercel.app/**", (route) => {
    if (route.request().method() === "POST") sent.push(route.request().postDataJSON().event);
    return route.fulfill({ status: 404, headers: cors });
  });
  await page.goto(`${BASE}/${MASTER}?lang=ru`);
  for (const [group, level, address] of [
    [0, "Слабый", "?lang=ru&phone=1"],
    [1, "Средний", "?lang=ru&phone=1&net=2"],
    [0, "Авто", "?lang=ru&net=2"],
  ]) {
    await page.waitForFunction(() => window.s4?.ready);
    await page.locator(".choice-of-quality .tab").click();
    await page.locator(".choice-of-quality fieldset").nth(group).getByText(level).click();
    await page.waitForURL((url) => url.search === address, { timeout: 8000 });
  }
  await page.waitForFunction(() => window.s4?.ready);
  assert.equal(await page.evaluate(() => window.s4.asked("net")), 2);
  await page.locator(".seal").click();
  await page.locator(".skip").click();
  await page.locator("main").waitFor({ state: "visible" });
  await page.locator(".choice-of-quality .tab").click();
  assert.ok((await page.locator(".choice-of-quality dl").innerText()).includes("средний, выбрали вы"));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "page is wider than the screen");
  assert.deepEqual(sent, [], "the owner's visits are not counted");
  // The ordinary link knows nothing of all this.
  await page.goto(`${BASE}/?lang=ru`);
  await page.waitForFunction(() => window.s4?.ready);
  assert.equal(await page.locator(".choice-of-quality").count(), 0);
  assert.deepEqual(errors, []);
  await context.close();
  return "owner's link " + MASTER;
}

(async () => {
  let failed = 0;
  const only = process.argv[2],
    wants = (part) => !only || only === part;
  const report = (name, job) =>
    job.then(
      (text) => console.log("ok  ", text || name),
      (error) => {
        failed++;
        console.error("FAIL", name, error.message);
      },
    );
  if (wants("files")) await report("files, calendar and link preview", files());
  // Without a graphics chip the browser draws the valley by itself, slowly but truly.
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  if (wants("guests"))
    for (let i = 0; i < CASES.length; i += 3)
      await Promise.all(CASES.slice(i, i + 3).map((test, k) => report(test.join(" "), guest(browser, test, i + k))));
  if (wants("film")) await Promise.all([["ru", 390, 844], ["ky", 320, 568]].map((test) => report("film " + test, film(browser, ...test))));
  if (wants("flight")) {
    await report("grounded", grounded(browser));
    await Promise.all([["ru", 390, 660], ["kk", 320, 568]].map((test) => report("flight " + test, flight(browser, ...test))));
  }
  if (wants("slow")) await report("slow", slow(browser));
  if (wants("owner")) await report("owner", owner(browser));
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
