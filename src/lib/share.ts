import { wedding } from "../config";
import { SITE_LANGUAGE } from "../config/invitation-site";
import { dictionary } from "../text";
import { dayMonth } from "./when";

/** What a messenger shows for the link, in the site's own language. */
export const shareLang = SITE_LANGUAGE ?? "ky";
const latin = ["uz", "tr", "en"].includes(shareLang),
  d = dictionary(shareLang);
export const share = {
  names: latin ? wedding.latin : wedding.names,
  title: d.title,
  date: wedding.date.slice(0, 10).split("-").reverse().join(" · "),
  heading: `${(latin ? wedding.latin : wedding.names).join(" & ")} — ${d.title}`,
  description: `${d.hello} ${dayMonth(wedding.date, shareLang)} ${wedding.date.slice(0, 4)}, ${wedding.date.slice(11, 16)} · ${latin ? wedding.venueLatin : wedding.venue}, ${d.address}`,
};
