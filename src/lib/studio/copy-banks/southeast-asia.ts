// Indonesian, Malay, Filipino, Vietnamese, Thai; plus Swahili and Afrikaans.
import type { CopyBank } from "./types";

export const indonesian: CopyBank = {
  line: "Everyday Indonesian (not Malay): kamu or Kak for casual brands, Anda if formal; prices like Rp25.000; buttons like Beli Sekarang, Pesan Sekarang, Selengkapnya; offers like Gratis Ongkir; write risiko.",
  formality: "kamu / Kak for casual brands, Anda (capital A) where formal.",
  buttons: ["Beli Sekarang", "Pesan Sekarang", "Selengkapnya", "Hubungi Kami"],
  offers: "Diskon 20%, Beli 1 Gratis 1, Gratis Ongkir.",
  numbers: "Rp25.000.",
  spelling: [
    ["resiko", "risiko"],
    ["aktifitas", "aktivitas"],
    ["apotik", "apotek"],
    ["nasehat", "nasihat"],
  ],
  calques: [
    ["kami telah menutupi anda", "serahkan pada kami"],
    ["pengubah permainan", "sebutkan apa yang benar-benar berubah"],
    ["penghantaran percuma", "gratis ongkir"],
  ],
};

export const malay: CopyBank = {
  line: "Natural Malaysian Malay (not Indonesian): anda, or casual awak/korang; prices like RM19.90; buttons like Beli Sekarang, Tempah Sekarang; offers like Diskaun 20%, Penghantaran percuma.",
  formality: "anda by default.",
  buttons: ["Beli Sekarang", "Tempah Sekarang", "Ketahui Lebih Lanjut", "Hubungi Kami"],
  offers: "Diskaun 20%, Beli 1 Percuma 1, Penghantaran percuma.",
  numbers: "RM1,234.50.",
  calques: [
    ["diskon", "diskaun"],
    ["gratis ongkir", "penghantaran percuma"],
    ["ongkir", "kos penghantaran"],
    ["pengubah permainan", "nyatakan apa yang benar-benar berubah"],
  ],
};

export const filipino: CopyBank = {
  line: "Filipino as people post it: natural Taglish is fine, po for politeness, no deep or word-for-word Tagalog; prices like ₱199; buttons like Order na, Mag-book na, Alamin pa; offers like Buy 1 Take 1.",
  formality: "po / kayo for polite service voices, ka / mo for casual ones.",
  buttons: ["Order na", "Bumili na", "Mag-book na", "Alamin pa", "Message us"],
  offers: "20% off, Buy 1 Take 1, Libreng delivery.",
  numbers: "₱1,234.50.",
  calques: [
    ["sinasakop ka namin", "kami na ang bahala"],
    ["huwag nang tumingin pa", "nandito na ang hanap mo"],
  ],
};

export const vietnamese: CopyBank = {
  line: "Natural Vietnamese with full tone marks: bạn, anh/chị or quý khách, kept consistent; prices like 199.000đ; buttons like Mua ngay, Đặt lịch, Tìm hiểu thêm; write sử dụng, xử lý, bổ sung.",
  formality: "bạn for most brands, anh / chị for service, quý khách where formal.",
  buttons: ["Mua ngay", "Đặt hàng ngay", "Đặt lịch", "Tìm hiểu thêm"],
  offers: "Giảm 20%, Mua 1 tặng 1, Miễn phí vận chuyển.",
  numbers: "199.000đ or 199k.",
  spelling: [
    ["xử dụng", "sử dụng"],
    ["sử lý", "xử lý"],
    ["xúc tích", "súc tích"],
    ["chuẩn đoán", "chẩn đoán"],
    ["sát nhập", "sáp nhập"],
    ["bổ xung", "bổ sung"],
    ["xắp xếp", "sắp xếp"],
  ],
  calques: [["chúng tôi đã bao phủ bạn", "cứ để chúng tôi lo"]],
};

export const thai: CopyBank = {
  line: "Natural Thai, polite particles (ค่ะ/คะ or ครับ) matching one brand voice, no spaces between words; buttons like สั่งเลย, จองคิว, ดูเพิ่มเติม; offers like ซื้อ 1 แถม 1, ส่งฟรี; write นะคะ, not นะค่ะ.",
  formality: "คุณ with polite particles from one voice.",
  buttons: ["ซื้อเลย", "สั่งเลย", "จองคิว", "ดูเพิ่มเติม", "ทักแชท"],
  offers: "ลด 20%, ซื้อ 1 แถม 1, ส่งฟรี.",
  numbers: "199 บาท or ฿199.",
  matching: "anywhere",
  spelling: [
    ["นะค่ะ", "นะคะ"],
    ["อนุญาติ", "อนุญาต"],
    ["สังเกตุ", "สังเกต"],
    ["โอกาศ", "โอกาส"],
    ["เวปไซต์", "เว็บไซต์"],
  ],
  calques: [["เรามีคุณครอบคลุม", "ให้เราดูแลคุณ"]],
};

export const swahili: CopyBank = {
  line: "Natural East African Swahili with correct noun-class agreement; common loanwords are fine; buttons like Nunua sasa, Agiza sasa; no word-for-word English idioms.",
  buttons: ["Nunua sasa", "Agiza sasa"],
};

export const afrikaans: CopyBank = {
  line: "Natural Afrikaans (not Dutch): jy, or u where formal, with the double negative (nie … nie); compounds as one word; buttons like Koop nou, Bestel nou, Lees meer.",
  formality: "jy by default, u where formal.",
  buttons: ["Koop nou", "Bestel nou", "Lees meer"],
  numbers: "R199.",
};
