/**
 * A guest's way through the invitation: every language, a personal link, the calendar,
 * the reply form and the link preview. Works for the template and for its copies.
 *
 *   npm run build && npx next start -p 3200
 *   BASE_URL=http://localhost:3200 npm test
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
const LANGUAGE = read("config/invitation-site.ts").match(/SITE_LANGUAGE: Lang \| null = (?:"(\w+)"|null)/)[1] || "ky";
const config = read("config.ts");
const pair = (key) => JSON.parse(config.match(new RegExp(key + ": (\\[[^\\]]*\\])"))[1]);
const NAMES = pair("names"),
  LATIN = pair("latin"),
  START = new Date(config.match(/date: "([^"]+)"/)[1]);
const CASES = [["ky", 320, 640], ["ru", 360, 740], ["kk", 375, 667], ["uz", 390, 844], ["tr", 430, 932], ["en", 768, 1024]];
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
  for (const tag of ["og:title", "og:description", "og:image", "twitter:card"]) assert.ok(page.includes(tag), tag);
  const picture = await get("/share.jpg");
  assert.equal(picture.headers.get("content-type"), "image/jpeg");
  assert.ok((await picture.arrayBuffer()).byteLength < 300_000, "link picture is too heavy for messengers");
  const stamp = START.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  for (const [lang] of CASES)
    assert.ok((await (await get(`/calendar/${lang}.ics`)).text()).includes("DTSTART:" + stamp), "calendar " + lang);
  if (ID !== "s4") {
    // A client's site must not keep the sample couple.
    const sample = ["Данияр", "Айпери", "Daniyar", "Aiperi"].filter((name) => ![...NAMES, ...LATIN].includes(name));
    for (const file of readdirSync(SRC, { recursive: true }))
      if (/\.tsx?$/.test(file))
        for (const name of sample) assert.ok(!read(file).includes(name), `${name} is left in src/${file}`);
  }
}

async function guest(browser, [lang, width, height], index) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: width < 600 });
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
  await page.waitForTimeout(300);
  const couple = ["uz", "tr", "en"].includes(lang) ? LATIN : NAMES;
  assert.equal(await page.locator(".coverText strong").innerText(), couple.join(" & "));
  assert.ok(/Асан|Asan/.test(await page.locator(".coverText .guest").innerText()), "greeting");
  assert.equal(await page.locator(".demo").count(), ID === "s4" ? 1 : 0, "catalogue buttons");
  await page.waitForTimeout(400);
  await page.locator(".seal").click();
  await page.locator(".skip").click();
  await page.locator("main").waitFor({ state: "attached" });
  const words = await page.locator("main").innerText();
  assert.ok(!/[{}]|undefined|NaN/.test(words), "unfilled words");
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
  await page.locator('.reply button[type="submit"], .reply form .btn').first().click();
  await page.locator(".reply [role=status]").waitFor();
  const reply = sent.find((event) => event.event === "reply");
  assert.ok(reply, "reply is sent");
  assert.equal(reply.site, ID);
  assert.equal(reply.attend, index % 2 ? "no" : "yes");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "page is wider than the screen");
  assert.deepEqual(errors, []);
  await context.close();
  return `${lang} ${width}px`;
}

(async () => {
  let failed = 0;
  const report = (name, job) =>
    job.then(
      (text) => console.log("ok  ", text || name),
      (error) => {
        failed++;
        console.error("FAIL", name, error.message);
      },
    );
  await report("files, calendar and link preview", files());
  const browser = await chromium.launch();
  for (let i = 0; i < CASES.length; i += 3)
    await Promise.all(CASES.slice(i, i + 3).map((test, k) => report(test.join(" "), guest(browser, test, i + k))));
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
