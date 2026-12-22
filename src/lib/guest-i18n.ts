/**
 * «Умный» перевод персонального обращения (?guest=…) на язык сайта.
 * Ссылку могут написать на одном из шести языков (ky, ru, kk, uz, tr, en), кириллицей или латиницей,
 * а гость может переключить язык — обращение должно звучать естественно на каждом языке.
 *
 * Работает без интернета и без внешних сервисов (правила + словарь):
 *  - союз «и»: жана / и / және, мен, бен, пен / va, bilan / ve, ile / and, &;
 *  - «X Y менен» / «X Y bilan» (пара) → «X и Y»;
 *  - семья: «Абдиевдер үй-бүлөсү» ↔ «семья Абдиевых» / «Абдиевы» ↔ «… отбасы» ↔ «…lar oilasi» ↔ «… ailesi»;
 *  - «с супругом / супругой / детьми / сыном / дочерью / семьёй», «вместе»;
 *  - обращения: эже, байке, агай, мырза / господин / janob / Bey, айым / госпожа / xonim / Hanım
 *    (на русском и узбекском «господин/janob» ставится перед именем);
 *  - слова-приветствия в начале («Урматтуу», «Уважаемый», «Sevgili», «Hurmatli» …) убираются —
 *    приветствие уже есть в шаблоне;
 *  - имена: кириллица ↔ латиница (Адилет ↔ Adilet, Ayşe → Айше, Shoxrux → Шохрух),
 *    турецкая ↔ узбекская латиница (Ayşe ↔ Ayshe), ү/ө/ң → у/о/н на русском.
 * Общий файл шаблонов S1 и S2 (одинаковая копия в обоих репозиториях).
 */
export type GuestLang = "ky" | "ru" | "kk" | "uz" | "tr" | "en";
export type LocalizedGuest = { name: string; plural: boolean };

type Forms = Record<GuestLang, string>;
const LANGS: GuestLang[] = ["ky", "ru", "kk", "uz", "tr", "en"];

const norm = (s: string) =>
  s.toLocaleLowerCase().replace(/i̇/g, "i").replace(/[’‘ʻʼ`']/g, "'").replace(/ё/g, "е");

/* ===================== Словарь ===================== */
type Kind = "and" | "phrase" | "title" | "greet" | "affection" | "with";
type Entry = {
  id: string;
  kind: Kind;
  out: Forms | ((female: boolean) => Forms);
  match: string[];
  plural?: boolean;
  /** для обращений: в каких языках слово стоит перед именем */
  before?: GuestLang[];
};

const SPOUSE = (female: boolean): Forms => ({
  ky: "жубайы менен",
  ru: female ? "с супругом" : "с супругой",
  kk: "жұбайымен",
  uz: "turmush o‘rtog‘i bilan",
  tr: "eşiyle",
  en: "with their spouse",
});

const DICT: Entry[] = [
  { id: "and", kind: "and", out: { ky: "жана", ru: "и", kk: "және", uz: "va", tr: "ve", en: "and" },
    match: ["жана", "и", "және", "жане", "va", "ve", "and", "&", "ile", "мен", "бен", "пен"], plural: true },
  { id: "wife", kind: "phrase", out: { ky: "аялы менен", ru: "с супругой", kk: "жұбайымен", uz: "rafiqasi bilan", tr: "eşiyle", en: "with his wife" },
    match: ["аялы менен", "с супругой", "с женой", "rafiqasi bilan", "xotini bilan", "әйелімен", "karısıyla"], plural: true },
  { id: "husband", kind: "phrase", out: { ky: "күйөөсү менен", ru: "с супругом", kk: "жұбайымен", uz: "turmush o‘rtog‘i bilan", tr: "eşiyle", en: "with her husband" },
    match: ["күйөөсү менен", "с супругом", "с мужем", "eri bilan", "күйеуімен", "kocasıyla"], plural: true },
  { id: "spouse", kind: "phrase", out: SPOUSE,
    match: ["жубайы менен", "жары менен", "жубайыңыз менен", "жұбайымен", "жұбайы мен", "жұбайыңызбен",
      "turmush o'rtog'i bilan", "turmush o'rtog'ingiz bilan", "eşiyle", "eşi ile", "eşinizle", "с супругой/супругом", "с супругом/супругой"], plural: true },
  { id: "andSpouse", kind: "phrase",
    out: (female: boolean): Forms => ({ ky: "жана жубайы", ru: female ? "и супруг" : "и супруга", kk: "және жұбайы", uz: "va turmush o‘rtog‘i", tr: "ve eşi", en: "and spouse" }),
    match: ["жана жубайы", "жана жубайыңыз", "и супруга", "и супруг", "и жена", "и муж", "және жұбайы", "va turmush o'rtog'i", "va rafiqasi", "ve eşi", "ve eşleri", "жубайы", "eşi"], plural: true },
  { id: "andKids", kind: "phrase", out: { ky: "жана балдары", ru: "и дети", kk: "және балалары", uz: "va farzandlari", tr: "ve çocukları", en: "and children" },
    match: ["жана балдары", "жана балдарыңыз", "и дети", "және балалары", "va farzandlari", "va bolalari", "ve çocukları", "балдары", "çocukları"], plural: true },
  { id: "kids", kind: "phrase", out: { ky: "балдары менен", ru: "с детьми", kk: "балаларымен", uz: "farzandlari bilan", tr: "çocuklarıyla", en: "with their children" },
    match: ["балдары менен", "балдарыңыз менен", "с детьми", "с детками", "балаларымен", "балаларыңызбен",
      "farzandlari bilan", "farzandlaringiz bilan", "bolalari bilan", "çocuklarıyla", "çocuklarınızla", "çocuklarıyla birlikte"], plural: true },
  { id: "son", kind: "phrase", out: { ky: "уулу менен", ru: "с сыном", kk: "ұлымен", uz: "o‘g‘li bilan", tr: "oğluyla", en: "with their son" },
    match: ["уулу менен", "с сыном", "ұлымен", "o'g'li bilan", "oğluyla", "oğlu ile"], plural: true },
  { id: "daughter", kind: "phrase", out: { ky: "кызы менен", ru: "с дочерью", kk: "қызымен", uz: "qizi bilan", tr: "kızıyla", en: "with their daughter" },
    match: ["кызы менен", "с дочерью", "с дочкой", "қызымен", "qizi bilan", "kızıyla", "kızı ile"], plural: true },
  { id: "withFamily", kind: "phrase", out: { ky: "үй-бүлөсү менен", ru: "с семьёй", kk: "отбасымен", uz: "oilasi bilan", tr: "ailesiyle", en: "with their family" },
    match: ["үй-бүлөсү менен", "үй-бүлөңүз менен", "с семьей", "со своей семьей", "отбасымен", "отбасыңызбен",
      "oilasi bilan", "oilangiz bilan", "ailesiyle", "ailenizle", "ailesi ile"], plural: true },
  { id: "together", kind: "phrase", out: { ky: "менен бирге", ru: "вместе", kk: "бірге", uz: "birga", tr: "birlikte", en: "together" },
    match: ["менен бирге", "вместе", "бірге", "birga", "birlikte"], plural: true },
  { id: "sister", kind: "title", out: { ky: "эже", ru: "эже", kk: "әпке", uz: "opa", tr: "abla", en: "" },
    match: ["эже", "эжеке", "әпке", "апке", "opa", "opajon", "abla"] },
  { id: "brother", kind: "title", out: { ky: "байке", ru: "байке", kk: "аға", uz: "aka", tr: "ağabey", en: "" },
    match: ["байке", "байкеси", "аке", "аға", "ага", "ағасы", "aka", "akajon", "ağabey", "abi"] },
  { id: "teacher", kind: "title", out: { ky: "агай", ru: "агай", kk: "ағай", uz: "ustoz", tr: "hocam", en: "" },
    match: ["агай", "ағай", "ustoz", "hoca", "hocam"] },
  { id: "mr", kind: "title", out: { ky: "мырза", ru: "господин", kk: "мырза", uz: "janob", tr: "Bey", en: "Mr." },
    match: ["мырза", "господин", "janob", "bey", "бей", "mr", "mr.", "мистер"], before: ["ru", "uz", "en"] },
  { id: "mrs", kind: "title", out: { ky: "айым", ru: "госпожа", kk: "ханым", uz: "xonim", tr: "Hanım", en: "Ms." },
    match: ["айым", "ханым", "ханум", "госпожа", "xonim", "hanım", "hanim", "mrs", "mrs.", "ms", "ms."], before: ["ru", "en"] },
  { id: "affection", kind: "affection",
    out: (female): Forms => ({
      ky: "сүйүктүү", ru: female ? "дорогая" : "дорогой",
      kk: "сүйікті", uz: "sevimli", tr: "sevgili", en: "dear",
    }),
    match: ["сүйүктүү", "суйуктуу", "суюктуу", "suyuktuu", "süyüktüü", "сүйікті", "sevimli",
      "севимли", "дорогая", "дорогой", "sevgili", "dear"] },
  { id: "greet", kind: "greet", out: { ky: "", ru: "", kk: "", uz: "", tr: "", en: "" },
    match: ["урматтуу", "кадырлуу", "уважаемый", "уважаемая", "уважаемые", "дорогие",
      "құрметті", "қымбатты", "hurmatli", "aziz", "azizim", "sayın", "değerli"] },
  { id: "with", kind: "with", out: { ky: "жана", ru: "и", kk: "және", uz: "va", tr: "ve", en: "and" },
    match: ["менен", "bilan"], plural: true },
];

const INDEX = DICT.flatMap((e) => e.match.map((m) => ({ e, words: norm(m).split(" ") })))
  .sort((a, b) => b.words.length - a.words.length);

/* ===================== Письмо имён ===================== */
const CYR = /[а-яёүөңәғқұіһ]/i;
const LATIN = /[a-zçşğıöüâîûäñ]/i;

/** Кириллица → латиница (uz или tr) */
const C2L: Record<string, [string, string]> = {
  а: ["a", "a"], б: ["b", "b"], в: ["v", "v"], г: ["g", "g"], д: ["d", "d"], е: ["e", "e"], ё: ["yo", "yo"],
  ж: ["j", "c"], з: ["z", "z"], и: ["i", "i"], й: ["y", "y"], к: ["k", "k"], л: ["l", "l"], м: ["m", "m"],
  н: ["n", "n"], о: ["o", "o"], п: ["p", "p"], р: ["r", "r"], с: ["s", "s"], т: ["t", "t"], у: ["u", "u"],
  ф: ["f", "f"], х: ["x", "h"], ц: ["ts", "ts"], ч: ["ch", "ç"], ш: ["sh", "ş"], щ: ["sh", "ş"], ъ: ["", ""],
  ы: ["i", "ı"], ь: ["", ""], э: ["e", "e"], ю: ["yu", "yu"], я: ["ya", "ya"],
  ү: ["u", "ü"], ө: ["o‘", "ö"], ң: ["ng", "ng"], ә: ["a", "e"], ғ: ["g‘", "ğ"], қ: ["q", "k"], ұ: ["u", "u"],
  і: ["i", "i"], һ: ["h", "h"],
};

function matchCase(src: string, out: string): string {
  if (!out) return out;
  const upper = src !== src.toLocaleLowerCase();
  return upper ? out[0].toUpperCase() + out.slice(1) : out;
}

export function toLatin(s: string, lang: "uz" | "tr"): string {
  const k = lang === "uz" ? 0 : 1;
  let out = "";
  for (const ch of s) {
    const m = C2L[ch.toLocaleLowerCase()];
    out += m ? matchCase(ch, m[k]) : ch;
  }
  return out;
}

/** Латиница → кириллица; правила: [латиница, ky, ru, kk]. Длинные сочетания — первыми. */
type L2C = [string, string, string, string];
const UZ_L2C: L2C[] = [
  ["o'", "ө", "о", "ө"], ["g'", "г", "г", "ғ"], ["sh", "ш", "ш", "ш"], ["ch", "ч", "ч", "ч"], ["ng", "ң", "нг", "ң"],
  ["yo", "ё", "ё", "ё"], ["yu", "ю", "ю", "ю"], ["ya", "я", "я", "я"], ["ye", "е", "е", "е"], ["ts", "ц", "ц", "ц"],
  ["a", "а", "а", "а"], ["b", "б", "б", "б"], ["c", "ц", "ц", "ц"], ["d", "д", "д", "д"], ["e", "е", "е", "е"],
  ["f", "ф", "ф", "ф"], ["g", "г", "г", "г"], ["h", "х", "х", "х"], ["i", "и", "и", "и"], ["j", "ж", "ж", "ж"],
  ["k", "к", "к", "к"], ["l", "л", "л", "л"], ["m", "м", "м", "м"], ["n", "н", "н", "н"], ["o", "о", "о", "о"],
  ["p", "п", "п", "п"], ["q", "к", "к", "қ"], ["r", "р", "р", "р"], ["s", "с", "с", "с"], ["t", "т", "т", "т"],
  ["u", "у", "у", "у"], ["v", "в", "в", "в"], ["w", "в", "в", "в"], ["x", "х", "х", "х"], ["y", "й", "й", "й"],
  ["z", "з", "з", "з"],
];
const TR_L2C: L2C[] = [
  ["ya", "я", "я", "я"], ["yu", "ю", "ю", "ю"], ["yü", "ю", "ю", "ю"], ["ye", "е", "е", "е"], ["yo", "ё", "ё", "ё"],
  ["ç", "ч", "ч", "ч"], ["ş", "ш", "ш", "ш"], ["ğ", "г", "г", "ғ"], ["ı", "ы", "ы", "ы"], ["ö", "ө", "о", "ө"],
  ["ü", "ү", "ю", "ү"], ["â", "а", "а", "а"], ["î", "и", "и", "и"], ["û", "у", "у", "у"], ["c", "дж", "дж", "дж"],
  ["j", "ж", "ж", "ж"], ["x", "кс", "кс", "кс"], ["q", "к", "к", "қ"], ["w", "в", "в", "в"], ["h", "х", "х", "х"],
  ...UZ_L2C.filter(([l]) => l.length === 1 && !"cjxqwh".includes(l)),
];

function latinToCyr(word: string, src: "uz" | "tr", lang: "ky" | "ru" | "kk"): string {
  const rules = src === "tr" ? TR_L2C : UZ_L2C;
  const col = lang === "ky" ? 1 : lang === "ru" ? 2 : 3;
  const lower = norm(word);
  // апостроф после согласной (d'Arc, O'Neil — не узбекское o‘/g‘): иностранное имя, оставляем как есть
  if (/(^|[^aeiouoöüıg])'/.test(lower) || /^o'n/.test(lower)) return word;
  let out = "";
  for (let i = 0; i < lower.length; ) {
    if (lower[i] === "'") { i++; continue; } // узбекский тутуқ белгиси: Ra'no → Рано
    // в начале слова «e» → «э» (Emre → Эмре, Elmira → Эльмира)
    if (i === 0 && lower[0] === "e") { out += "э"; i++; continue; }
    // ru: «ü» после согласной → «ю» (Gül → Гюль), в начале → «у» (Ümit → Умит)
    if (lang === "ru" && src === "tr" && lower[i] === "ü" && i === 0) { out += "у"; i++; continue; }
    const r = rules.find(([l]) => lower.startsWith(l, i));
    if (r) { out += r[col]; i += r[0].length; } else { out += lower[i]; i++; }
  }
  if (lang === "ru" && src === "tr") out = out.replace(/юл$/, "юль");
  return matchCase(word, out);
}

/** Турецкая ↔ узбекская латиница */
function latinToLatin(word: string, src: "uz" | "tr", lang: "uz" | "tr"): string {
  if (src === lang) return word;
  const w = norm(word);
  if (/(^|[^aeiouoöüıg])'/.test(w) || /^o'n/.test(w)) return word; // d'Arc, O'Neil
  const out = src === "tr"
    ? w.replace(/c/g, "j").replace(/ş/g, "sh").replace(/ç/g, "ch").replace(/ğ/g, "g‘").replace(/ı/g, "i").replace(/ö/g, "o‘")
        .replace(/ü/g, "u").replace(/[âä]/g, "a").replace(/î/g, "i").replace(/û/g, "u")
    : w.replace(/o'/g, "ö").replace(/g'/g, "ğ").replace(/sh/g, "ş").replace(/ch/g, "ç").replace(/x/g, "h")
        .replace(/q/g, "k").replace(/j/g, "c");
  return matchCase(word, out);
}

const RU_SIMPLE: Record<string, string> = { ү: "у", Ү: "У", ө: "о", Ө: "О", ң: "н", Ң: "Н", ә: "а", Ә: "А", ғ: "г", Ғ: "Г", қ: "к", Қ: "К", ұ: "у", Ұ: "У", і: "и", І: "И", һ: "х", Һ: "Х" };

const EN_LATIN: Record<string, string> = { ж: "zh", х: "kh", қ: "k", ғ: "g", ө: "o", щ: "shch", ы: "y" };
function nameIn(word: string, lang: GuestLang, latinSrc: "uz" | "tr"): string {
  if (lang === "en") {
    return [...word].map((ch) => {
      const lower = ch.toLocaleLowerCase();
      return matchCase(ch, EN_LATIN[lower] ?? C2L[lower]?.[0] ?? ch);
    }).join("");
  }
  if (CYR.test(word)) {
    if (lang === "uz" || lang === "tr") return toLatin(word, lang);
    if (lang === "ru") return word.replace(/[үҮөӨңҢәӘғҒқҚұҰіІһҺ]/g, (c) => RU_SIMPLE[c]);
    return word;
  }
  if (LATIN.test(word)) {
    if (lang === "uz" || lang === "tr") return latinToLatin(word, latinSrc, lang);
    return latinToCyr(word, latinSrc, lang);
  }
  return word;
}

/** Откуда латиница: турецкая (ç ş ğ ı ö ü, ve, ailesi …) или узбекская/прочая */
function detectLatin(text: string): "uz" | "tr" {
  const t = norm(text);
  if (/[çşğıöüâîû]/.test(t) || /(^|\s)(ve|ile|ailesi|bey|hanım|hanim|sayın|sevgili)(\s|$)/.test(t)) return "tr";
  return "uz";
}

/* ===================== Семья по фамилии ===================== */
const FRONT = /[еэиөүәі]/i;
const ROUND_BACK = /[оуёю]/i;
const ROUND_FRONT = /[өү]/i;
const VOWEL = /[аеёиоуыэюяөүәіұ]/i;

/** Кыргызский/казахский суффикс множественного числа (Абдиев → Абдиевдер) */
function plural(base: string, lang: "ky" | "kk"): string {
  const vowels = base.match(new RegExp(VOWEL.source, "gi")) ?? ["а"];
  const v = vowels[vowels.length - 1];
  const last = base.slice(-1).toLocaleLowerCase();
  let c = "д";
  if (VOWEL.test(last) || "рйуў".includes(last)) c = "л";
  else if ("кпстфхцчшщ".includes(last)) c = "т";
  else if (lang === "kk" && "бвгд".includes(last)) c = "т";
  let a = "а";
  if (lang === "ky" && ROUND_FRONT.test(v)) a = "ө";
  else if (lang === "ky" && ROUND_BACK.test(v)) a = "о";
  else if (FRONT.test(v)) a = "е";
  return base + c + a + "р";
}

const ruGenitivePlural = (base: string) => (/(ов|ев|ёв|ин|ын)$/i.test(base) ? base + "ых" : base);

const PL_SUFFIX = /(дар|дер|дор|дөр|тар|тер|тор|төр|лар|лер|лор|лөр)$/i;
const FAMILY_WORD = /^(үй-бүлөсү|үй-бүлөсүнө|үй-бүлөсүн|отбасы|отбасына|отбасын|oilasi|oilasiga|oilasini|ailesi|ailesine|ailesini|family)$/;

type FamilyHit = { base: string; len: number };

function familyAt(words: string[], i: number): FamilyHit | null {
  const w = words[i], next = words[i + 1];
  if (!w) return null;
  const nw = next ? norm(next) : "";
  const after = words[i + 2] ? norm(words[i + 2]) : "";
  if (/^(менен|bilan)$/.test(after)) return null; // «… үй-бүлөсү менен» — это «с семьёй»
  if (FAMILY_WORD.test(nw)) {
    let base = w.replace(PL_SUFFIX, "");
    if (/^oila/.test(nw)) base = w.replace(/(lar|ler)$/i, "");
    if (/^aile/.test(nw)) base = w.replace(/(lar|ler)$/i, "");
    if (base.length < 2) base = w;
    return { base, len: 2 };
  }
  // ru: «семья Абдиевых» (только понятная фамилия на -ых/-их)
  if (/^семь[яиеюей]+$/.test(norm(w)) && next && /^\p{L}+(ых|их)$/iu.test(next) && next.length > 4) {
    return { base: next.slice(0, -2), len: 2 };
  }
  // ru: «Абдиевы» / «Ивановы» — вся семья
  if (/^\p{Lu}\p{L}+(ов|ев|ёв|ин|ын)ы$/u.test(w) && words.length === 1) {
    return { base: w.slice(0, -1), len: 1 };
  }
  return null;
}

function familyIn(base: string, lang: GuestLang, latinSrc: "uz" | "tr"): string {
  const b = nameIn(base, lang, latinSrc);
  switch (lang) {
    case "ky": return `${CYR.test(b) ? plural(b, "ky") : b} үй-бүлөсү`;
    case "kk": return `${CYR.test(b) ? plural(b, "kk") : b} отбасы`;
    case "ru": return `семья ${ruGenitivePlural(b)}`;
    case "uz": return `${b}lar oilasi`;
    case "tr": return `${b} ailesi`;
    case "en": return `${b} family`;
  }
}

/** Похоже на женское имя (для «с супругом» / «с супругой» на русском) */
function looksFemale(name: string): boolean {
  return /(а|я|гүл|гуль|гул|кыз|уу|ым|ия|ерим|ээрим|бермет|жамал|a|gul|gül|ye|iye)$/i.test(name);
}

/* ===================== Разбор ===================== */
type Seg = { text: string; kind: "name" | "word" | "title"; entry?: Entry; punct?: string; female?: boolean };

export function localizeGuestName(raw: string, lang: GuestLang): LocalizedGuest {
  const text = raw.replace(/үй\s+бүлө/gi, "үй-бүлө").replace(/үйбүлө/gi, "үй-бүлө").replace(/\s+/g, " ").trim();
  const latinSrc = detectLatin(text);
  // слова и знаки препинания в конце слова («Адилет,» → «Адилет» + «,»)
  const words: string[] = [];
  const puncts: string[] = [];
  for (const t of text.split(" ")) {
    const m = t.match(/^(.*?)([,.;:!]*)$/u)!;
    if (m[1]) { words.push(m[1]); puncts.push(m[2]); } else if (puncts.length) puncts[puncts.length - 1] += m[2];
  }

  const segs: Seg[] = [];
  let pluralFlag = false;
  let lastName = "";
  for (let i = 0; i < words.length; ) {
    const hit = INDEX.find(({ words: pw }) => pw.every((x, k) => words[i + k] !== undefined && norm(words[i + k]) === x));
    if (hit) {
      const e = hit.e;
      const end = i + hit.words.length;
      const punct = puncts[end - 1];
      if (e.kind === "greet") {
        if (segs.length === 0) { i = end; continue; } // приветствие в начале — убираем
      } else if (e.kind === "affection") {
        // В начале обращение уже добавит шаблон. Внутри фразы сохраняем обращение к следующему гостю.
        if (segs.length && end < words.length) {
          segs.push({ text: "", kind: "word", entry: e, punct, female: looksFemale(words[end]) });
        }
        i = end;
        continue;
      } else if (e.kind === "with") {
        // «X Y менен» → «X и Y»: вставляем союз перед последним именем
        const lastIdx = segs.length - 1;
        if (lastIdx >= 1 && segs[lastIdx].kind === "name" && segs[lastIdx - 1].kind === "name" && end === words.length) {
          segs.splice(lastIdx, 0, { text: "", kind: "word", entry: DICT[0] });
          pluralFlag = true;
          i = end;
          continue;
        }
        if (end < words.length) { // «Adilet bilan Adelina» — союз между именами
          segs.push({ text: "", kind: "word", entry: DICT[0], punct });
          pluralFlag = true;
          i = end;
          continue;
        }
      } else {
        segs.push({ text: "", kind: e.kind === "title" ? "title" : "word", entry: e, punct, female: looksFemale(lastName) });
        if (e.plural) pluralFlag = true;
        i = end;
        continue;
      }
    }
    const fam = familyAt(words, i);
    if (fam) {
      segs.push({ text: familyIn(fam.base, lang, latinSrc), kind: "word", punct: puncts[i + fam.len - 1] });
      pluralFlag = true;
      i += fam.len;
      continue;
    }
    lastName = words[i];
    segs.push({ text: nameIn(words[i], lang, latinSrc), kind: "name", punct: puncts[i] });
    i++;
  }

  // форма слов из словаря
  for (const s of segs) {
    if (!s.entry) continue;
    const forms = typeof s.entry.out === "function" ? s.entry.out(s.female ?? false) : s.entry.out;
    s.text = forms[lang];
  }

  // обращения («господин», «Bey» …): перед именем или после — как принято в языке
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if (s.kind !== "title" || !s.entry) continue;
    const wantBefore = s.entry.before?.includes(lang) ?? false;
    // имя, к которому относится обращение: перед ним (Ахмет бей) или после (господин Ахмет)
    let a = i - 1;
    while (a >= 0 && segs[a].kind === "name") a--;
    let runStart = a + 1, runEnd = i; // [runStart, runEnd)
    if (runStart === i) {
      let b = i + 1;
      while (b < segs.length && segs[b].kind === "name") b++;
      runStart = i + 1; runEnd = b;
    }
    if (runStart >= runEnd) continue;
    const titleBefore = runStart > i;
    if (titleBefore === wantBefore) continue;
    segs.splice(i, 1);
    const at = titleBefore ? runEnd - 1 : runStart; // индексы сдвинулись на 1 при удалении
    if (wantBefore) segs.splice(at, 0, s);
    else segs.splice(at, 0, s);
    if (!titleBefore) i++; // перескочить перенесённое имя
  }

  const name = segs.filter((s) => s.text).map((s) => s.text + (s.punct ?? "")).join(" ").replace(/\s+([,.;:!])/g, "$1").trim();
  return { name: name || raw, plural: pluralFlag };
}

export { LANGS as GUEST_LANGS };
