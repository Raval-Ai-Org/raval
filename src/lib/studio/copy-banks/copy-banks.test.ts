import { describe, expect, it } from "vitest";
import { CONTENT_LANGUAGES } from "@/lib/brand-look/languages";
import { copyBankLine, nativeCopyIssues } from ".";

const VARIANTS = [
  "Arabic (Gulf)",
  "Egyptian Arabic",
  "Formal Arabic",
  "Spanish (Spain)",
  "Latin American Spanish",
  "Brazilian Portuguese",
  "Portuguese (Portugal)",
  "English and Arabic (bilingual)",
];

/** Correct, natural copy that must never be flagged. */
const GOOD: Record<string, string[]> = {
  Arabic: [
    "اطلب الآن واستمتع بخصم 20% على جميع المنتجات، والتوصيل مجاني. إن شاء الله نشوفكم قريباً!",
    "هل تعبت من الانتظار؟ احجز موعدك أونلاين ولكن لا تنسَ تأكيده. هذا العرض لفترة محدودة.",
  ],
  "Arabic (Gulf)": ["وش تنتظر؟ اطلب الحين ويوصلك لين باب بيتك."],
  "Egyptian Arabic": ["عايز قهوة تظبط دماغك؟ اطلب دلوقتي وهتوصلك سخنة."],
  Urdu: [
    "ابھی آرڈر کریں اور 20% رعایت پائیں۔ ہماری ٹیم آپ کی خدمت میں حاضر ہے، انشاءاللہ آپ خوش ہوں گے۔",
    "کیا آپ نے ہمارا نیا مینو دیکھا؟ مزید جانیں۔",
  ],
  "Roman Urdu": [
    "Aaj ka offer dekha? Abhi order karein aur free delivery paayein. Shukriya!",
    "Hamari nayi collection dastiyab hai, ek dafa zaroor visit karein. الحمدللہ",
  ],
  Hindi: [
    "अभी ऑर्डर करें और पाएं 20% की छूट। हमारी तरफ़ से आपको दिवाली की शुभकामनाएं और आशीर्वाद।",
    "आपका भविष्य उज्ज्वल हो। और जानें।",
  ],
  Spanish: [
    "¿Buscas el regalo perfecto? Compra ahora y recibe envío gratis a través de nuestra tienda.",
    "No busques más: tu café de siempre, ahora al siguiente nivel. ¡Te esperamos! https://x.co/a?b=1",
  ],
  "Spanish (Spain)": ["¿Habéis probado ya la app? Descárgala en tu móvil."],
  "Latin American Spanish": ["Descarga la app en tu celular y agenda tu cita."],
  Portuguese: ["Com certeza você vai amar. Peça já, a partir de R$ 19,90, com frete grátis."],
  "Portuguese (Portugal)": [
    "Descarrega a app no teu telemóvel. Portes grátis. Terapia celular explicada.",
  ],
  French: [
    "Ne cherchez pas plus loin : commandez parmi nos nouveautés, livraison offerte.",
    "Nous vous avons couvert de cadeaux, bien sûr. Quel que soit votre style, on s'occupe de tout.",
  ],
  German: ["Jetzt bestellen und 20 % sparen. Unser Standard bleibt: gar nicht lange warten."],
  Italian: [
    "Qual è il tuo gusto? Un po' di tutto, perché ci pensiamo noi. Soprattutto il proprio.",
  ],
  Dutch: ["Bestel nu, wij regelen het onmiddellijk. Zoek niet verder."],
  Turkish: [
    "Her şey hazır! %20 indirim ve ücretsiz kargo, sadece bu hafta. Yalnız online.",
    "%20-%50 arası indirim. Orijinal ürünler, sürpriz hediyeler herkese.",
  ],
  Indonesian: ["Pesan sekarang, Kak! Gratis ongkir tanpa risiko, aktivitas jadi lancar."],
  Malay: ["Tempah sekarang dan nikmati diskaun 20% serta penghantaran percuma."],
  Filipino: ["Order na po! Buy 1 Take 1 at libreng delivery ngayong weekend."],
  Thai: ["สั่งเลยวันนี้ ส่งฟรีนะคะ ได้รับอนุญาตแล้ว โอกาสดีแบบนี้ดูเพิ่มเติมที่เว็บไซต์"],
  Vietnamese: ["Mua ngay hôm nay, giảm 20%. Sản phẩm dễ sử dụng, cứ để chúng tôi lo xử lý."],
  Korean: [
    "지금 주문하면 무료배송! 며칠 안 남았어요. 금세 품절됐어요.",
    "지금 새로워진 당신의 하루를 만나보세요.",
  ],
  Japanese: ["こんにちは。24時間ご利用いただけます。詳しくはこちら。次のレベルへ。"],
  "Chinese (Simplified)": ["现在下单享8折，全场包邮。我们期待与您见面，快节奏的生活也要好好吃饭。"],
  "Chinese (Traditional)": ["立即預約享8折優惠，全館免運。歡迎觀看我們的最新影片。"],
  Persian: ["همین حالا سفارش دهید؛ ارسال رایگان است. سپاسگزاریم که ما را انتخاب می‌کنید."],
  Hebrew: ["הזמינו עכשיו ותיהנו מ־20% הנחה ומשלוח חינם. אנחנו דואגים לכם."],
  Bengali: ["এখনই কিনুন, এই মুহূর্তে ২০% ছাড়। আমাদের পণ্য ব্যবহার করে দেখুন।"],
  Polish: ["Na pewno znasz to uczucie. Zamów teraz, w ogóle bez kosztów dostawy."],
  Russian: ["В общем, всё просто: закажите сегодня, а будущий визит уже со скидкой."],
  Ukrainian: ["Беріть участь протягом тижня. Не стійте на протязі!"],
  Greek: ["Θέλεις καφέ; Κλείσε ραντεβού τώρα. Why not?"],
};

const BAD: [string, string][] = [
  ["Arabic", "ارتقِ بعملك إلى المستوى التالي"],
  ["Arabic", "ولاكن العرض مستمر"],
  ["Urdu", "یہ آفر محدود ھے"],
  ["Urdu", "پيزا گرم ہے"],
  ["Roman Urdu", "Kripya hamein message karein"],
  ["Roman Urdu", "ابھی آرڈر کریں اور رعایت پائیں"],
  ["Hindi", "आज की तेज़-तर्रार दुनिया में"],
  ["Spanish", "Quieres más? Te tenemos cubierto."],
  ["Spanish (Spain)", "Descarga la app en tu celular."],
  ["Portuguese", "Temos você coberto."],
  ["French", "Ne vous inquiétez pas, nous vous avons couvert."],
  ["German", "Keine Sorge, wir haben Sie abgedeckt."],
  ["Italian", "Qual’è il tuo preferito?"],
  ["Dutch", "Geen zorgen, we hebben je gedekt."],
  ["Turkish", "Herşeyi 20% indirimle alın"],
  ["Indonesian", "Tanpa resiko!"],
  ["Malay", "Diskon besar hari ini"],
  ["Filipino", "Huwag nang tumingin pa!"],
  ["Thai", "ขอบคุณนะค่ะ"],
  ["Vietnamese", "Dễ dàng xử dụng"],
  ["Korean", "품절됬어요"],
  ["Japanese", "こんにちわ！"],
  ["Chinese (Simplified)", "我們的優惠開始了"],
  ["Chinese (Traditional)", "这个优惠开始了"],
  ["Persian", "سپاسگذاریم"],
  ["Hebrew", "אל דאגה, יש לנו אותך מכוסה"],
  ["Bengali", "আমরা আপনাকে কভার করেছি"],
  ["Polish", "Napewno warto"],
  ["Russian", "Мы вас покрыли"],
  ["Ukrainian", "Приймайте участь!"],
  ["Greek", "Θέλεις καφέ?"],
];

describe("copy banks", () => {
  it("has a short line for every content language but English, and the variants", () => {
    const labels = CONTENT_LANGUAGES.map((l) => l.label).filter((l) => l !== "English");
    for (const label of [...labels, ...VARIANTS]) {
      const line = copyBankLine(label);
      expect(line, label).toBeTruthy();
      expect(line!.length, `${label}: ${line!.length}`).toBeLessThanOrEqual(220);
    }
  });

  it("says nothing for English or an unknown language", () => {
    for (const language of ["English", "Klingon", "", null, undefined]) {
      expect(copyBankLine(language)).toBeNull();
      expect(nativeCopyIssues("resiko herşey Kripya", language)).toEqual([]);
    }
  });

  it("picks the right bank for close labels", () => {
    expect(copyBankLine("Roman Urdu")).not.toBe(copyBankLine("Urdu"));
    expect(copyBankLine("Chinese (Traditional)")).not.toBe(copyBankLine("Chinese (Simplified)"));
    expect(copyBankLine("Arabic (Gulf)")).not.toBe(copyBankLine("Arabic"));
    expect(copyBankLine("English and Arabic (bilingual)")).toBe(copyBankLine("Arabic"));
  });

  it.each(Object.entries(GOOD))("never flags natural %s", (language, sentences) => {
    for (const s of sentences) expect(nativeCopyIssues(s, language), s).toEqual([]);
  });

  it.each(BAD)("flags translated or misspelled %s: %s", (language, sentence) => {
    expect(nativeCopyIssues(sentence, language).length).toBeGreaterThan(0);
  });

  it("matches vowelled Arabic and skips whole-text checks when bilingual", () => {
    expect(nativeCopyIssues("وَلَاكِن", "Arabic")).toHaveLength(1);
    expect(nativeCopyIssues("Ready to order?", "English and Spanish (bilingual)")).toEqual([]);
  });

  it("returns at most four reasons", () => {
    const text = "resiko aktifitas apotik nasehat pengubah permainan";
    expect(nativeCopyIssues(text, "Indonesian")).toHaveLength(4);
  });
});
