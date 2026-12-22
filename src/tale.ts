import { wedding, type Lang } from "./config";
import { dayMonth } from "./lib/when";

// Sample love story: year, title, text. Timed to the film behind it.
// {he}, {she}, {day} and {year} come from src/config.ts.
const story: Record<Lang, [string, string, string][]> = {
  ru: [
    ["2007", "Роза из бабушкиного сада", "Семилетний {he} сорвал самую красивую розу и понёс её через весь двор, забыв про уколотые пальцы."],
    ["2007", "Девочка из соседнего дома", "{she} взяла цветок и спрятала один лепесток в любимую книгу. А осенью её семья переехала в другой город."],
    ["2023", "Дождь и старая книга", "Шестнадцать лет спустя ливень загнал их в одну книжную лавку. Из её старой книги выпал сухой лепесток. «Это же моя роза», — сказал он."],
    ["2026", "Одна роза, один вопрос", "Рассвет на Иссык-Куле. Он снова принёс ей розу, а в бутоне было кольцо. Она сказала «да» раньше, чем он договорил."],
    ["{year}", "Продолжение — вместе с вами", "{day} мы откроем новую главу. И очень хотим, чтобы в ней были вы."],
  ],
  ky: [
    ["2007", "Чоң эненин багындагы роза", "{he} жети жашта эле. Ал эң сулуу розаны үзүп алып, манжаларына тикен киргенин да унутуп, бүт короону аралап көтөрүп жөнөдү."],
    ["2007", "Коңшу үйдөгү кыз", "{she} гүлдү алып, бир желекчесин сүйүктүү китебинин арасына катып койду. Ал эми күзүндө анын үй-бүлөсү башка шаарга көчүп кетти."],
    ["2023", "Жамгыр жана эски китеп", "Он алты жылдан кийин нөшөр экөөнү бир китеп дүкөнүнө айдап кирди. Кыздын эски китебинен кургак желекче түштү. «Бул менин розам го», — деди жигит."],
    ["2026", "Бир роза, бир суроо", "Ысык-Көлдө таң атып жаткан. Ал кайра роза алып келди, гүлдүн ичинде шакек бар эле. Кыз суроо бүтө электе эле «ооба» деди."],
    ["{year}", "Уландысы — сиздер менен", "{day} күнү биз жаңы баракты ачабыз. Ал баракта сиздердин да болушуңуздарды чын жүрөктөн каалайбыз."],
  ],
  kk: [
    ["2007", "Әженің бағындағы раушан", "{he} жеті жаста еді. Ол ең әдемі раушанды үзіп алып, саусағына тікен кіргенін де ұмытып, бүкіл ауланы кесіп өтті."],
    ["2007", "Көрші үйдегі қыз", "{she} гүлді алып, бір күлтесін сүйікті кітабының арасына жасырып қойды. Ал күзде оның отбасы басқа қалаға көшіп кетті."],
    ["2023", "Жаңбыр мен ескі кітап", "Он алты жылдан кейін нөсер екеуін бір кітап дүкеніне тап қылды. Қыздың ескі кітабынан кепкен күлте түсті. «Бұл менің раушаным ғой», — деді жігіт."],
    ["2026", "Бір раушан, бір сұрақ", "Ыстықкөлде таң атып келе жатқан. Ол тағы да раушан әкелді, гүлдің ішінде сақина бар еді. Қыз сұрақ аяқталмай жатып «иә» деді."],
    ["{year}", "Жалғасы — сіздермен бірге", "{day} күні біз жаңа парақ ашамыз. Сол парақта сіздердің де болғандарыңызды шын жүректен қалаймыз."],
  ],
  uz: [
    ["2007", "Buvijonning bog‘idagi atirgul", "{he} yetti yoshda edi. U eng chiroyli atirgulni uzib, barmoqlariga tikan kirganini ham unutib, butun hovlidan olib o‘tdi."],
    ["2007", "Qo‘shni uydagi qiz", "{she} gulni olib, bitta bargini sevimli kitobi orasiga yashirib qo‘ydi. Kuzda esa uning oilasi boshqa shaharga ko‘chib ketdi."],
    ["2023", "Yomg‘ir va eski kitob", "O‘n olti yildan keyin jala ikkalasini bitta kitob do‘koniga olib kirdi. Qizning eski kitobidan qurigan gulbarg tushdi. «Bu mening atirgulim-ku», — dedi yigit."],
    ["2026", "Bir atirgul, bir savol", "Issiqko‘lda tong otayotgan edi. U yana atirgul olib keldi, gulning ichida uzuk bor edi. Qiz savol tugamasidanoq «ha» dedi."],
    ["{year}", "Davomi — siz bilan birga", "{day} kuni biz yangi sahifa ochamiz. Unda siz ham bo‘lishingizni chin dildan istaymiz."],
  ],
  tr: [
    ["2007", "Büyükannenin bahçesindeki gül", "{he} yedi yaşındaydı. En güzel gülü kopardı ve parmaklarına batan dikenleri unutup onu bütün avlu boyunca taşıdı."],
    ["2007", "Komşu evdeki kız", "{she} çiçeği aldı ve bir yaprağını en sevdiği kitabın arasına sakladı. O sonbahar ailesi başka bir şehre taşındı."],
    ["2023", "Yağmur ve eski bir kitap", "On altı yıl sonra sağanak ikisini de aynı kitapçıya sürükledi. Kızın eski kitabından kurumuş bir gül yaprağı düştü. “Bu benim gülüm,” dedi {he}."],
    ["2026", "Bir gül, bir soru", "Issık Göl’de gün doğuyordu. Ona yine bir gül getirdi, bu kez içinde bir yüzük vardı. {she}, soru bitmeden “evet” dedi."],
    ["{year}", "Devamı sizinle", "{day} günü yeni bir sayfa açıyoruz. O sayfada sizin de olmanızı yürekten istiyoruz."],
  ],
  en: [
    ["2007", "A rose from Grandma’s garden", "{he} was seven. He picked the loveliest rose and carried it across the whole courtyard, forgetting his pricked fingers."],
    ["2007", "The girl next door", "{she} took the flower and hid one petal in her favourite book. That autumn her family moved to another city."],
    ["2023", "Rain and an old book", "Sixteen years later a downpour drove them both into the same bookshop. A dry petal slipped from her old book. “That’s my rose,” he said."],
    ["2026", "One rose, one question", "Sunrise at Issyk-Kul. He brought her a rose again, this time with a ring inside. She said yes before he could finish."],
    ["{year}", "To be continued, with you", "On {day} we open a new chapter. We would love you to be in it."],
  ],
};

export function tale(lang: Lang) {
  const [he, she] = ["uz", "tr", "en"].includes(lang) ? wedding.latin : wedding.names,
    words: Record<string, string> = {
      he,
      she,
      day: dayMonth(wedding.date, lang),
      year: wedding.date.slice(0, 4),
    };
  return story[lang].map((chapter) =>
    chapter.map((text) => text.replace(/\{(\w+)\}/g, (_, key: string) => words[key])),
  ) as [string, string, string][];
}
