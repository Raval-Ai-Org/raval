// Nordic, Central and Eastern European languages, Greek and Turkish.
import type { CopyBank } from "./types";

export const swedish: CopyBank = {
  line: "Natural, plain Swedish with du; compounds written as one word; buttons like Köp nu, Boka tid, Läs mer; no word-for-word English idioms.",
  buttons: ["Köp nu", "Boka tid", "Läs mer"],
  calques: [["vi har dig täckt", "vi fixar det"]],
};

export const norwegian: CopyBank = {
  line: "Natural Norwegian Bokmål with du; compounds written as one word; buttons like Kjøp nå, Bestill time, Les mer; no word-for-word English idioms, no Danish forms.",
  buttons: ["Kjøp nå", "Bestill time", "Les mer"],
  calques: [["vi har deg dekket", "vi ordner det"]],
};

export const danish: CopyBank = {
  line: "Natural Danish with du; compounds written as one word; buttons like Køb nu, Bestil tid, Læs mere; no word-for-word English idioms.",
  buttons: ["Køb nu", "Bestil tid", "Læs mere"],
  calques: [["vi har dig dækket", "vi klarer det"]],
};

export const finnish: CopyBank = {
  line: "Natural Finnish with informal sinä forms; compounds written as one word, correct case endings; buttons like Osta nyt, Varaa aika, Lue lisää; no word-for-word English idioms.",
  buttons: ["Osta nyt", "Varaa aika", "Lue lisää"],
};

export const polish: CopyBank = {
  line: "Natural Polish: direct ty forms in ads (Pan/Pani where formal), correct cases; prices like 19,99 zł; buttons like Kup teraz, Umów wizytę, Dowiedz się więcej; write na pewno, w ogóle.",
  formality: "ty in consumer ads, Pan / Pani / Państwo where formal.",
  buttons: ["Kup teraz", "Zamów teraz", "Umów wizytę", "Sprawdź", "Dowiedz się więcej"],
  offers: "-20%, 1+1 gratis, Darmowa dostawa.",
  numbers: "1 234,56 zł.",
  spelling: [
    ["wogóle", "w ogóle"],
    ["napewno", "na pewno"],
    ["narazie", "na razie"],
    ["wziąść", "wziąć"],
    ["włanczać", "włączać"],
  ],
  calques: [["w dzisiejszym szybko zmieniającym się świecie", "nazwij prawdziwą sytuację klienta"]],
};

export const czech: CopyBank = {
  line: "Natural Czech: vy by default (ty for a young voice), full diacritics; prices like 199 Kč; buttons like Objednat, Rezervovat, Zjistit více; write výjimka, byste, abychom.",
  formality: "vy by default.",
  buttons: ["Koupit", "Objednat", "Rezervovat", "Zjistit více"],
  numbers: "1 234,56 Kč.",
  spelling: [
    ["vyjímka", "výjimka"],
    ["by jste", "byste"],
    ["aby jsme", "abychom"],
    ["standart", "standard"],
  ],
};

export const romanian: CopyBank = {
  line: "Natural Romanian with full diacritics (ă â î ș ț): tu in consumer ads, dumneavoastră where formal; buttons like Comandă acum, Programează-te, Află mai multe; write de asemenea.",
  formality: "tu in consumer ads.",
  buttons: ["Cumpără acum", "Comandă acum", "Programează-te", "Află mai multe"],
  numbers: "1.234,56 lei.",
  spelling: [
    ["deasemenea", "de asemenea"],
    ["deasemeni", "de asemenea"],
  ],
};

export const hungarian: CopyBank = {
  line: "Natural Hungarian: tegezés in consumer ads (önözés where formal), correct long vowels; prices like 1 990 Ft; buttons like Rendelj most, Foglalj időpontot, Tudj meg többet; write muszáj.",
  formality: "Informal address in consumer ads, formal where the sector asks.",
  buttons: ["Rendelj most", "Foglalj időpontot", "Tudj meg többet"],
  numbers: "1 234 Ft, amount first.",
  spelling: [["muszály", "muszáj"]],
};

export const greek: CopyBank = {
  line: "Natural Greek with correct accents: εσύ for casual brands, εσείς where polite; the Greek question mark is ; ; prices like 19,90 €; buttons like Αγόρασε τώρα, Κλείσε ραντεβού, Μάθε περισσότερα.",
  formality: "Singular for casual brands, plural where polite; never mixed.",
  buttons: ["Αγόρασε τώρα", "Κλείσε ραντεβού", "Μάθε περισσότερα"],
  numbers: "1.234,56 €.",
  textCheck: (t) =>
    /\p{Script=Greek}\s*\?/u.test(t) ? ['Greek ends a question with ";", not "?"'] : [],
};

export const ukrainian: CopyBank = {
  line: "Natural Ukrainian without Russian calques (брати участь, протягом, наступний): ви by default; prices like 199 грн; buttons like Замовити, Записатися, Дізнатися більше.",
  formality: "ви by default.",
  buttons: ["Купити", "Замовити", "Записатися", "Дізнатися більше"],
  numbers: "1 234,56 грн.",
  calques: [
    [/(?<!\p{L})прийм(?:ати|ай|айте|аємо|ає|ають) участь(?!\p{L})/u, "брати участь"],
    ["на протязі дня", "протягом дня"],
    ["на протязі тижня", "протягом тижня"],
    ["на протязі місяця", "протягом місяця"],
    ["на протязі року", "протягом року"],
    ["слідуючий", "наступний"],
  ],
};

export const russian: CopyBank = {
  line: "Natural Russian: вы in lower case in ads (ты only for a young voice); prices like 1 990 ₽; buttons like Заказать, Записаться, Узнать больше; write в общем, прийти, будущий.",
  formality: "вы, lower case, in public copy.",
  buttons: ["Купить", "Заказать", "Записаться", "Узнать больше"],
  offers: "Скидка 20%, 1+1, Бесплатная доставка.",
  numbers: "1 234,56 ₽.",
  spelling: [
    ["вообщем", "в общем"],
    ["придти", "прийти"],
    ["будующий", "будущий"],
    ["зделать", "сделать"],
    ["координально", "кардинально"],
  ],
  calques: [
    ["мы вас покрыли", "мы всё возьмём на себя"],
    ["мы покрыли вас", "мы всё возьмём на себя"],
    ["не смотрите дальше", "всё нужное есть здесь"],
    ["в сегодняшнем быстро меняющемся мире", "назовите реальную ситуацию клиента"],
  ],
};

export const turkish: CopyBank = {
  line: "Natural Turkish: siz (sen for a young voice); percent sign before the number (%20 indirim); prices like 199,90 TL; buttons like Hemen Al, Randevu Al, Keşfet; write her şey, yalnız, yanlış.",
  formality: "siz by default.",
  buttons: ["Hemen Al", "Sipariş Ver", "Randevu Al", "Keşfet", "Daha Fazla Bilgi"],
  offers: "%20 indirim, 1 alana 1 bedava, Ücretsiz kargo.",
  numbers: "1.234,56 TL.",
  matching: "start",
  spelling: [
    ["herşey", "her şey"],
    ["birşey", "bir şey"],
    ["yalnış", "yanlış"],
    ["yanlız", "yalnız"],
    ["herkez", "herkes"],
    ["orjinal", "orijinal"],
    ["süpriz", "sürpriz"],
  ],
  calques: [
    ["sizi kapsadık", "gerisi bizde"],
    ["daha fazla aramayın", "aradığınız burada"],
  ],
  textCheck: (t) =>
    /\d%(?!\s?\d)/u.test(t.replace(/https?:\/\/\S+/gu, ""))
      ? ['Turkish puts "%" before the number (%20)']
      : [],
};
