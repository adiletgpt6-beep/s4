import type { Lang } from "../config";

const months: Record<Lang, string> = {
  ky: "январь февраль март апрель май июнь июль август сентябрь октябрь ноябрь декабрь",
  ru: "января февраля марта апреля мая июня июля августа сентября октября ноября декабря",
  kk: "қаңтар ақпан наурыз сәуір мамыр маусым шілде тамыз қыркүйек қазан қараша желтоқсан",
  uz: "yanvar fevral mart aprel may iyun iyul avgust sentabr oktabr noyabr dekabr",
  tr: "Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık",
  en: "January February March April May June July August September October November December",
};

/** "18 сентября" for a date written as 2027-09-18…, in the guest's language. */
export function dayMonth(date: string, lang: Lang) {
  const [, month, day] = date.slice(0, 10).split("-").map(Number);
  return day + (lang === "ky" || lang === "uz" ? "-" : " ") + months[lang].split(" ")[month - 1];
}
