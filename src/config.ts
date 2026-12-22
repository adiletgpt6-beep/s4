export const wedding = {
  names: ["Данияр", "Айпери"],
  latin: ["Daniyar", "Aiperi"],
  date: "2027-09-18T17:00:00+06:00",
  // Guests are asked to answer by this day; "" hides the sentence.
  replyBy: "2027-09-08",
  venue: "Ала-Тоо",
  venueLatin: "Ala-Too",
  map: "https://2gis.kg/bishkek/firm/70000001021696566",
  colors: ["#eedfbe", "#cba37b", "#bf8580", "#8a4544", "#523239"],
  schedule: ["17:00", "17:30", "18:30", "20:00", "21:30"],
};
export const languages = {
  ky: "Кыргызча",
  ru: "Русский",
  kk: "Қазақша",
  uz: "O‘zbekcha",
  tr: "Türkçe",
  en: "English",
};
export type Lang = keyof typeof languages;
