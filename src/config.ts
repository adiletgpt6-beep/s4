export const wedding = {
  names: ["Азамат", "Айдана"],
  latin: ["Azamat", "Aidana"],
  date: "2027-09-18T17:00:00+06:00",
  venue: "NAVAT",
  map: "https://www.google.com/maps/search/?api=1&query=NAVAT+114%2F1+Kievskaya+Bishkek",
  colors: ["#eedfbe", "#cba37b", "#bf8580", "#8a4544", "#523239"],
  schedule: ["17:00", "18:00", "19:00", "21:00"],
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
