// Chinese (both scripts), Japanese and Korean.
import type { CopyBank } from "./types";

/** At least two different characters that belong to the other script. */
const otherScript = (text: string, chars: string) =>
  [...new Set(text)].filter((c) => chars.includes(c)).length >= 2;

const SIMPLIFIED_ONLY = "们这个买购优开关说时务费员网页单预联";
const TRADITIONAL_ONLY = "們這個買購優開關說時務費員網頁單預聯";

export const chineseSimplified: CopyBank = {
  line: "Natural mainland Chinese in Simplified characters, full-width punctuation: 你 casual, 您 polite; 20% off is 8折; buttons like 立即购买, 立即预约, 了解更多; offers like 买一送一, 包邮.",
  formality: "你 for most consumer brands, 您 for premium and formal.",
  buttons: ["立即购买", "立即下单", "立即预约", "了解更多", "联系我们"],
  offers: "8折 (20% off), 买一送一, 包邮.",
  numbers: "¥199 or 199元; dates as 12月7日.",
  matching: "anywhere",
  spelling: [
    ["迫不急待", "迫不及待"],
    ["再接再励", "再接再厉"],
    ["一如继往", "一如既往"],
  ],
  calques: [
    ["快节奏的世界", "直接说顾客的真实场景"],
    ["游戏改变者", "说清楚到底改变了什么"],
  ],
  textCheck: (t) =>
    otherScript(t, TRADITIONAL_ONLY) ? ["Traditional characters in Simplified Chinese copy"] : [],
};

export const chineseTraditional: CopyBank = {
  line: "Natural Taiwan-style Chinese in Traditional characters, full-width punctuation and 「」: 影片 not 視頻; 20% off is 8折; buttons like 立即購買, 立即預約, 了解更多; offers like 買一送一, 免運.",
  formality: "你 for most consumer brands, 您 for premium and formal.",
  buttons: ["立即購買", "立即下單", "立即預約", "了解更多", "聯絡我們"],
  offers: "8折 (20% off), 買一送一, 免運.",
  numbers: "NT$199 or 199元 in Taiwan.",
  matching: "anywhere",
  spelling: [
    ["迫不急待", "迫不及待"],
    ["再接再勵", "再接再厲"],
    ["一如繼往", "一如既往"],
  ],
  calques: [
    ["快節奏的世界", "直接說顧客的真實情境"],
    ["遊戲改變者", "說清楚到底改變了什麼"],
    ["視頻", "影片"],
  ],
  textCheck: (t) =>
    otherScript(t, SIMPLIFIED_ONLY) ? ["Simplified characters in Traditional Chinese copy"] : [],
};

export const japanese: CopyBank = {
  line: "Natural Japanese in です・ます, avoid あなた; consumer prices tax-included (税込); buttons like 今すぐ購入, ご予約はこちら, 詳しくはこちら; write ご利用いただけます, not ご利用できます.",
  formality: "です・ます; お客様 rather than あなた; keigo kept correct and not piled up.",
  buttons: ["今すぐ購入", "ご予約はこちら", "詳しくはこちら", "お問い合わせ"],
  offers: "20%OFF, 送料無料, 期間限定.",
  numbers: "1,200円（税込）; dates as 12月7日.",
  matching: "anywhere",
  spelling: [
    ["こんにちわ", "こんにちは"],
    ["こんばんわ", "こんばんは"],
    ["ご利用できます", "ご利用いただけます"],
  ],
  calques: [
    ["あなたをカバー", "おまかせください"],
    ["ペースの速い世界", "お客様の実際の場面を具体的に"],
    ["これ以上探さないで", "お探しのものはこちら"],
  ],
};

export const korean: CopyBank = {
  line: "Natural Korean, one polite style throughout (해요체 or 합니다체); buttons like 구매하기, 예약하기, 자세히 보기; offers like 20% 할인, 1+1, 무료배송; write 됐, 며칠, 금세.",
  formality: "해요체 or 합니다체, never mixed; 고객님 for the customer.",
  buttons: ["구매하기", "주문하기", "예약하기", "자세히 보기", "문의하기"],
  offers: "20% 할인, 1+1, 무료배송.",
  numbers: "12,000원; dates as 12월 7일.",
  matching: "anywhere",
  spelling: [
    ["됬", "됐"],
    ["몇일", "며칠"],
    ["어의없", "어이없"],
    ["금새", "금세"],
    ["웬지", "왠지"],
    ["왠만", "웬만"],
    ["뵈요", "봬요"],
  ],
  calques: [
    ["당신을 커버", "저희가 챙길게요"],
    ["더 멀리 보지 마세요", "찾으시던 것, 여기 있어요"],
  ],
};
