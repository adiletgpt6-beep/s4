import { languages, wedding, type Lang } from "../config";
import { dictionary } from "../text";

const HOURS = 5;
const latin = (lang: Lang) => ["uz", "tr", "en"].includes(lang);
const stamp = (d: Date) =>
  d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

function event(lang: Lang) {
  const d = dictionary(lang),
    start = new Date(wedding.date);
  return {
    title: `${(latin(lang) ? wedding.latin : wedding.names).join(" & ")} · ${d.title}`,
    place: `${latin(lang) ? wedding.venueLatin : wedding.venue}, ${d.address}`,
    start: stamp(start),
    end: stamp(new Date(+start + HOURS * 3600000)),
  };
}

export const calendarFiles = Object.keys(languages).map((lang) => lang + ".ics");

/** Opens the Google Calendar app or site with the wedding filled in. */
function googleCalendar(lang: Lang) {
  const e = event(lang);
  return (
    "https://calendar.google.com/calendar/render?" +
    new URLSearchParams({
      action: "TEMPLATE",
      text: e.title,
      dates: `${e.start}/${e.end}`,
      location: e.place,
      details: wedding.map,
    })
  );
}

// Apple's calendar takes the file straight from the page. Huawei phones without
// Google have only their own calendar, which reads the same file.
const readsFiles = (agent: string) =>
  /iPhone|iPad|iPod/.test(agent) ||
  (/Macintosh/.test(agent) && !/Chrome|Firefox/.test(agent)) ||
  (/HMSCore|HarmonyOS|HuaweiBrowser/.test(agent) && !/GMSCore/.test(agent));

/** One button for every guest: it opens the calendar that this device really has. */
export const calendarLink = (lang: Lang, agent: string) =>
  readsFiles(agent) ? `/calendar/${lang}.ics` : googleCalendar(lang);

const safe = (text: string) =>
  text.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
// Calendar files allow 75 bytes a line; longer ones continue after a space.
function fold(line: string) {
  const bytes = new TextEncoder();
  let out = "",
    size = 0;
  for (const letter of line) {
    const n = bytes.encode(letter).length;
    if (size + n > 74) {
      out += "\r\n ";
      size = 1;
    }
    out += letter;
    size += n;
  }
  return out;
}

/** The same event as a file. */
export function calendarFile(lang: Lang, site: string) {
  const e = event(lang);
  return (
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      `PRODID:-//Sakinah//${site}//EN`,
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `UID:wedding-${site}-${e.start}@sakinah.day`,
      `DTSTAMP:${stamp(new Date())}`,
      `DTSTART:${e.start}`,
      `DTEND:${e.end}`,
      `SUMMARY:${safe(e.title)}`,
      `LOCATION:${safe(e.place)}`,
      `URL:${wedding.map}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${safe(e.title)}`,
      "TRIGGER:-P1D",
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
    ]
      .map(fold)
      .join("\r\n") + "\r\n"
  );
}
