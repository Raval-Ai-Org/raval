// Arabic (and its voices), Persian, Urdu, Roman Urdu and Hebrew.
import type { CopyBank, Fix } from "./types";

const arabicSpelling: readonly Fix[] = [
  ["إنشاء الله", "إن شاء الله"],
  ["انشاء الله", "إن شاء الله"],
  ["لاكن", "لكن"],
  ["هاذا", "هذا"],
  ["هاذه", "هذه"],
  ["ذالك", "ذلك"],
  ["اللذي", "الذي"],
  ["اللتي", "التي"],
];

const arabicCalques: readonly Fix[] = [
  ["في عالم اليوم سريع", "اذكر الموقف الحقيقي للعميل مباشرة"],
  ["إلى المستوى التالي", "اذكر الفائدة نفسها، مثل: طوّر شغلك"],
  ["لا تنظر أبعد", "ما تبحث عنه تجده عندنا"],
  ["لقد غطيناك", "علينا الباقي"],
  ["قمنا بتغطيتك", "علينا الباقي"],
  ["هل أنت متعب من", "تعبت من / مللت من"],
  ["مغير اللعبة", "اذكر ما يتغيّر فعلاً"],
];

const arabicBase = {
  matching: "arabic",
  spelling: arabicSpelling,
  calques: arabicCalques,
  offers: "خصم 20%، اشترِ واحدة واحصل على الثانية مجاناً، توصيل مجاني.",
  numbers:
    "Currency after the number (ريال، درهم، جنيه). One digit system, Western or Arabic-Indic, per piece.",
} as const;

export const arabic: CopyBank = {
  ...arabicBase,
  line: "Clear, light Modern Standard Arabic written natively, not translated from English; one form of address throughout; buttons like اطلب الآن, احجز موعدك, تواصل معنا; write إن شاء الله, لكن, هذا.",
  formality: "One form of address (أنت or أنتم) kept throughout.",
  buttons: ["اطلب الآن", "تسوّق الآن", "احجز موعدك", "اعرف المزيد", "تواصل معنا"],
};

export const arabicGulf: CopyBank = {
  ...arabicBase,
  line: "Gulf Arabic as people post in Saudi and the UAE (الحين, أبغى/أبي, وش), warm and respectful, no stiff newsroom Arabic or Egyptian words; buttons like اطلب الحين, احجز موعدك, تواصل معنا.",
  buttons: ["اطلب الحين", "احجز موعدك", "تواصل معنا"],
};

export const arabicEgyptian: CopyBank = {
  ...arabicBase,
  line: "Egyptian colloquial Arabic (دلوقتي, عايز, إزاي, كده), friendly and natural, no formal Arabic or Gulf words; buttons like اطلب دلوقتي, احجز ميعادك, كلمنا.",
  buttons: ["اطلب دلوقتي", "احجز ميعادك", "كلمنا"],
};

export const arabicFormal: CopyBank = {
  ...arabicBase,
  line: "Formal Modern Standard Arabic with respectful plural where fitting, correct hamzas, no dialect words; buttons like اطلب الآن, احجز موعدك, تواصل معنا, اعرف المزيد.",
  buttons: ["اطلب الآن", "احجز موعدك", "اعرف المزيد", "تواصل معنا"],
};

/** Letters Persian or Urdu use and Arabic does not, marking a word as theirs. */
const PERSIAN_ONLY = /[پچژگ]/u;
const URDU_ONLY = /[ٹڈڑںھہےپچژگ]/u;

/** A word of this language typed with the Arabic keyboard's ك or ي. */
function arabicKeys(text: string, own: RegExp): string[] {
  const bad = text.split(/[^\p{L}\p{M}]+/u).find((w) => own.test(w) && /[كي]/u.test(w));
  return bad ? [`"${bad}" uses the Arabic ك or ي; type ک and ی`] : [];
}

export const persian: CopyBank = {
  line: "Natural Persian, polite شما with plural verbs; Persian ی and ک with half-space (می‌شود); prices usually in تومان; buttons like همین حالا بخرید, سفارش دهید, رزرو نوبت; write سپاسگزار.",
  formality: "شما with plural verbs.",
  buttons: ["همین حالا بخرید", "سفارش دهید", "رزرو نوبت", "اطلاعات بیشتر", "تماس با ما"],
  offers: "۲۰٪ تخفیف، ارسال رایگان.",
  numbers: "Persian digits are usual; تومان after the amount.",
  matching: "arabic",
  spelling: [
    ["سپاسگذار", "سپاسگزار"],
    ["سپاسگذاریم", "سپاسگزاریم"],
    ["راجب", "راجع به"],
    ["حتمن", "حتماً"],
  ],
  calques: [["در دنیای پرسرعت امروز", "موقعیت واقعی مشتری را مستقیم بگویید"]],
  textCheck: (t) => arabicKeys(t, PERSIAN_ONLY),
};

export const urdu: CopyBank = {
  line: "Everyday spoken Urdu with respectful آپ and کریں forms, common English words (آرڈر, ڈیلیوری) as people say them, not bookish translation; buttons like ابھی آرڈر کریں, مزید جانیں, رابطہ کریں; write ہے, not ھے.",
  formality: "آپ with کریں / دیکھیں. Never تو; تم only for a deliberately youthful voice.",
  buttons: ["ابھی آرڈر کریں", "ابھی خریدیں", "مزید جانیں", "رابطہ کریں"],
  offers: "20% رعایت، ایک خریدیں ایک مفت پائیں، مفت ڈیلیوری.",
  numbers: "Rs or روپے, usually with Western digits.",
  matching: "arabic",
  spelling: [
    ["ھے", "ہے"],
    ["ھیں", "ہیں"],
  ],
  calques: [
    ["اگلے درجے پر لے", "بتائیں کہ اصل میں کیا بہتر ہوگا"],
    ["مزید مت دیکھیں", "جو چاہیے وہ یہاں ہے"],
    ["آپ کو احاطہ", "باقی ہم پر چھوڑ دیں"],
    ["آج کی تیز رفتار دنیا", "گاہک کی اصل صورتحال سیدھی بتائیں"],
  ],
  textCheck: (t) => arabicKeys(t, URDU_ONLY),
};

export const romanUrdu: CopyBank = {
  line: "Roman Urdu as Pakistanis text: aap with karein, everyday English words kept, one spelling per word; never Urdu script or Hindi words (use shukriya, meherbani, dastiyab); buttons like Abhi order karein.",
  formality: "aap with karein / dekhein.",
  buttons: ["Abhi order karein", "Abhi book karein", "Mazeed janiye", "Humein message karein"],
  offers: "20% off, Buy 1 Get 1 Free, Free delivery.",
  numbers: "Rs 1,500.",
  calques: [
    ["kripya", "meherbani karke"],
    ["dhanyavad", "shukriya"],
    ["dhanyavaad", "shukriya"],
    ["uplabdh", "dastiyab / available"],
    ["vishesh", "khaas"],
    ["avsar", "mauqa"],
    ["agle darje par le", "seedha batayein kya behtar hoga"],
  ],
  // A greeting or a name in Arabic script is fine; whole phrases are not.
  textCheck: (t) =>
    (t.match(/\p{Script=Arabic}{2,}/gu) ?? []).length >= 4
      ? ["Roman Urdu is written in Latin letters, not Urdu script"]
      : [],
};

export const hebrew: CopyBank = {
  line: "Natural Israeli Hebrew; address in plural (הזמינו, גלו) or neutral forms (להזמנה) so no reader is left out, and keep gender and number agreement; buttons like להזמנה, לקביעת תור, למידע נוסף.",
  formality: "Plural imperative or neutral noun / infinitive forms.",
  buttons: ["לרכישה", "להזמנה", "לקביעת תור", "למידע נוסף", "צרו קשר"],
  offers: "20% הנחה, 1+1, משלוח חינם.",
  numbers: "₪ with the amount, 1,234.50.",
  matching: "hebrew",
  calques: [
    ["יש לנו אותך מכוסה", "אנחנו דואגים לזה"],
    ["יש לנו אתכם מכוסים", "אנחנו דואגים לזה"],
  ],
};
