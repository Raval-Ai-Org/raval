// Hindi, Bengali, Punjabi, Tamil, Telugu and Marathi.
import type { CopyBank } from "./types";

export const hindi: CopyBank = {
  line: "Spoken Hindi with आप, keeping everyday English words (ऑर्डर, डिलीवरी, ऑफ़र) instead of heavy Sanskritised translation; buttons like अभी ऑर्डर करें, अभी खरीदें, और जानें, संपर्क करें.",
  formality: "आप with करें forms.",
  buttons: ["अभी ऑर्डर करें", "अभी खरीदें", "और जानें", "बुक करें", "संपर्क करें"],
  offers: "20% की छूट, 1 खरीदें 1 मुफ़्त, मुफ़्त डिलीवरी.",
  numbers: "₹ before the amount, lakh grouping (₹1,50,000).",
  spelling: [
    ["आर्शीवाद", "आशीर्वाद"],
    ["उज्जवल", "उज्ज्वल"],
    ["शुभकामनाऐं", "शुभकामनाएं"],
  ],
  calques: [
    ["अगले स्तर पर ले", "सीधे बताएं कि क्या बेहतर होगा"],
    ["आपको कवर किया है", "बाकी हम पर छोड़ दें"],
    ["तेज़-तर्रार दुनिया", "ग्राहक की असली स्थिति सीधे बताएं"],
    ["तेज़ तर्रार दुनिया", "ग्राहक की असली स्थिति सीधे बताएं"],
  ],
};

export const bengali: CopyBank = {
  line: "Natural conversational Bengali (চলিত ভাষা, not সাধু) with আপনি; common English words like অর্ডার and ডেলিভারি are fine; buttons like এখনই কিনুন, অর্ডার করুন, আরও জানুন; write মুহূর্ত, ব্যবহার.",
  formality: "আপনি with করুন forms.",
  buttons: ["এখনই কিনুন", "অর্ডার করুন", "বুক করুন", "আরও জানুন", "যোগাযোগ করুন"],
  offers: "২০% ছাড়, ফ্রি ডেলিভারি.",
  numbers: "৳ before the amount in Bangladesh, ₹ in India.",
  spelling: [
    ["মুহুর্ত", "মুহূর্ত"],
    ["ব্যাবহার", "ব্যবহার"],
    ["ব্যাথা", "ব্যথা"],
  ],
  calques: [["আপনাকে কভার করেছি", "বাকিটা আমরা দেখছি"]],
};

export const punjabi: CopyBank = {
  line: "Natural spoken Punjabi in Gurmukhi with respectful ਤੁਸੀਂ, everyday English words kept as people say them, no word-for-word translation of English idioms.",
  formality: "ਤੁਸੀਂ.",
  buttons: ["ਹੁਣੇ ਖਰੀਦੋ"],
};

export const tamil: CopyBank = {
  line: "Natural modern Tamil with respectful நீங்கள், familiar English loanwords where people use them, no word-for-word translation of English idioms.",
  formality: "நீங்கள்.",
  buttons: ["இப்போது வாங்குங்கள்"],
};

export const telugu: CopyBank = {
  line: "Natural modern Telugu with respectful మీరు, familiar English loanwords where people use them, no word-for-word translation of English idioms.",
  formality: "మీరు.",
  buttons: ["ఇప్పుడే కొనండి"],
};

export const marathi: CopyBank = {
  line: "Natural Marathi (not Hindi wording) with respectful तुम्ही or आपण, familiar English loanwords where people use them, no word-for-word translation of English idioms.",
  formality: "तुम्ही / आपण.",
  buttons: ["आता खरेदी करा"],
};
