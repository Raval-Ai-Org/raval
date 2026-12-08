// Design schools (Round 11): how posts are usually made in each market group,
// and where one country differs. Habits of design and writing only, never
// claims about people and never a rule about who appears in a picture. A
// country note replaces its group's note, so each one stands on its own.
// Pure and browser-safe.

export type School = {
  /** The habit for every country in the group without a note of its own. */
  group: string;
  countries?: Readonly<Record<string, string>>;
};

/** Keyed by MARKET_GROUPS ids (markets.ts). */
export const DESIGN_SCHOOLS: Readonly<Record<string, School>> = {
  "north-america": {
    group: "One bold benefit headline, a big clear subject, confident colour, casual voice.",
    countries: {
      US: "One bold benefit headline, a big clear subject, confident colour, casual direct voice. Stiff corporate wording falls flat.",
      CA: "Clear and friendly, less hard-sell than US ads; Canadian spelling. French for Quebec is written natively, never word for word.",
    },
  },
  "uk-ireland": {
    group:
      "Plain, witty, understated; one idea with room around it. British spelling; hype reads cheap.",
    countries: {
      GB: "Dry wit and understatement over hype; one idea, confident type, real settings. British spelling; US hard-sell reads imported.",
      IE: "Warm, chatty and self-aware; real local settings, British-style spelling. UK-only references or flags read as not Irish.",
    },
  },
  "western-europe": {
    group:
      "Restrained, well-set layouts, few words, natural photography. Loud sale clutter reads cheap.",
    countries: {
      FR: "Art-directed and suggestive: elegant type, few words, wit or wordplay. Literal English translations and loud stickers read cheap.",
      DE: "Clear grid and hierarchy; concrete facts and proof beside the picture; leave room for long words. Vague hype is distrusted.",
      IT: "Design-led: rich natural light, texture and detail, elegant type, few words. Clip art and clumsy translation look cheap.",
      ES: "Warm, bright and conversational, playful wordplay. Spanish must be Spain's; Latin American phrasing reads imported.",
      PT: "Warm, calm, natural light, plain words. Portuguese must be European; Brazilian phrasing reads imported.",
      NL: "Direct and unfussy: plain claim, bold flat colour, good type, dry humour. Grand or flowery language reads false.",
      BE: "Understated, dry humour, tidy layout. Keep to one language per post; never assume French or Dutch speakers share references.",
      CH: "Precise grid, quiet colour, exact facts, few words. Swiss German writes ss, never ß. Hype and sloppy alignment read cheap.",
      AT: "Warm but tidy, real local scenery, plain words. German copy is Austrian (Jänner, not Januar).",
    },
  },
  nordics: {
    group:
      "Quiet layouts, lots of space, natural light, muted colour, honest plain claims. Boasting reads cheap.",
    countries: {
      DK: "Clean, design-conscious and relaxed: natural light, simple type, dry humour. Boasting and cluttered sale art read cheap.",
      FI: "Plain, direct and sparse: strong simple type, nature or real use, deadpan humour. Gushing claims read false.",
    },
  },
  "eastern-europe": {
    group:
      "Clear product, price and facts, tidy contemporary design, every local accent mark set correctly.",
    countries: {
      PL: "Clear offer and facts, confident type, witty wordplay welcome. Missing Polish letters (ą, ł, ż) look careless.",
      CZ: "Down-to-earth and wry; plain facts over grand claims, tidy layout. Every háček and accent must be right.",
      RO: "Bright, clear and friendly, offer stated plainly. Set ș and ț with comma below and keep all diacritics.",
      HU: "Clear facts, wry wordplay, tidy layout; leave room for long words. Broken ő or ű glyphs look cheap.",
      GR: "Sunlit, warm, conversational. Capitals in Greek drop accents; use a font with true Greek, not look-alikes.",
      UA: "Fresh contemporary design, confident colour, local identity worn lightly. Never mix in Russian wording or letters.",
    },
  },
  turkiye: {
    group:
      "Lively, warm, story-led; bold headline, clear offer. Keep İ and ı right in capitals. Arabian imagery reads foreign.",
  },
  gulf: {
    group:
      "Polished and spacious, rich but controlled colour; Arabic set right to left in its own type, never mirrored English.",
    countries: {
      AE: "Sleek premium look, often bilingual: Arabic and English each set properly, not squeezed together. Clip-art Arabesques look cheap.",
      SA: "Saudi places and textures, elegant lettering; Arabic copy in a Saudi voice. A Dubai skyline or stock desert reads foreign.",
      QA: "Refined and restrained: generous space, deep calm colour, elegant Arabic type, local places. Loud sale art cheapens it.",
      KW: "Chatty, witty Kuwaiti voice, clean modern layout, local places. Another country's landmarks or dialect read imported.",
      BH: "Warm, friendly and unshowy, clean layout, local streets and places. Borrowed Dubai or Riyadh landmarks read foreign.",
      OM: "Calm and understated: natural landscapes, local architecture, soft colour. Flashy skyline luxury reads foreign.",
    },
  },
  "levant-north-africa": {
    group:
      "Warm, conversational, local street and home detail; Arabic set natively. Stock desert clichés read foreign.",
    countries: {
      JO: "Warm and straightforward, local places and home detail, clear offer. Gulf luxury styling or another dialect reads imported.",
      LB: "Stylish, witty, design-literate; Arabic, French or English mixes are natural. Heavy-handed, dated layouts look cheap.",
      EG: "Humour and wordplay in Egyptian colloquial, lively colour, everyday scenes, bold type. Pharaoh clichés read touristy.",
      MA: "Warm colour and real local texture; French or Darija as the brand writes. Gulf phrasing and tourist-souk clichés read foreign.",
    },
  },
  "sub-saharan-africa": {
    group:
      "Bold, bright, energetic, real local settings, clear offer. Safari or tribal-pattern clichés read foreign.",
    countries: {
      NG: "Bold colour, big confident type, humour and swagger, city life; Pidgin only if the brand uses it. Safari clichés read foreign.",
      KE: "Bright, clear and practical, real town and daily-life settings; Sheng or Swahili only as the brand speaks. Skip safari clichés.",
      ZA: "Local wit and plain talk, varied everyday settings, bold colour. Christmas falls in summer; snow and safari clichés ring false.",
      GH: "Warm, colourful and upbeat, clear headline, real local settings and humour. Generic pan-African pattern art reads foreign.",
    },
  },
  "south-asia": {
    group:
      "Rich saturated colour, fuller layouts, clear offer, warm family and occasion cues; local script set properly.",
    countries: {
      PK: "Warm, rich colour, clear price and offer, local homes and streets; Roman Urdu is common. Hindi wording reads foreign.",
      IN: "Vivid colour, fuller layouts, clear price and offer, playful Hinglish where the brand uses it. Match region, not one India.",
      BD: "Bright, warm, clear offer, well-set Bangla, river-and-city local detail. Hindi wording or borrowed Indian motifs read foreign.",
      LK: "Fresh, warm colour, uncluttered offer, island settings; Sinhala and Tamil each set properly. Borrowed Indian cues read foreign.",
    },
  },
  "southeast-asia": {
    group:
      "Bright, friendly, mobile-first; offers stated up front and fuller layouts are normal. Stiff formality reads cold.",
    countries: {
      ID: "Cheerful colour, friendly casual Indonesian, big offer, fuller layouts, playful stickers. Stiff formal copy reads distant.",
      MY: "Bright, friendly, clear offer; casual English-Malay mixing is natural if the brand does it. Don't swap in Indonesian wording.",
      SG: "Clean, efficient, clear value and details; local places and food. Singlish only if the brand already talks that way.",
      PH: "Warm, upbeat and funny, bright colour, big readable offer, Taglish as the brand speaks. Cold minimalism can feel distant.",
      TH: "Playful, cute or comic, soft bright colour, expressive type with clean Thai line breaks. Never use royal imagery.",
      VN: "Bright, energetic, offer up front, fuller layouts. Every Vietnamese tone mark must be right in a font that supports it.",
    },
  },
  "east-asia": {
    group:
      "Mobile-first, carefully set characters, clear hierarchy even when full. Machine-translated text reads cheap.",
    countries: {
      CN: "Cover-style posts with a bold title, dense useful detail, polished images; red and gold read festive. Chinese is Simplified.",
      HK: "Fast, dense and punchy: big headline, clear price, witty Cantonese wordplay. Chinese is Traditional; mainland phrasing shows.",
      TW: "Friendly, soft and often illustrated, tidy but informative, gentle humour. Chinese is Traditional; mainland wording reads imported.",
      KR: "Clean, trend-aware, soft or crisp palettes, strong Hangul headline, text-led card sets. Dated clutter and awkward Korean show.",
      JP: "Detail is welcome: neatly ordered points, small labels, soft colour or mascots; premium goes airy. Odd line breaks look cheap.",
    },
  },
  oceania: {
    group:
      "Casual, sunny, plain-spoken, self-aware humour, real outdoor light. US-style hype and snowy Christmases read foreign.",
    countries: {
      NZ: "Relaxed, understated, natural light and landscape; te reo only correct, with macrons. Hype and snowy Christmases read foreign.",
    },
  },
  "latin-america": {
    group:
      "Vivid, warm, expressive; conversational voice and humour, written in the country's own language and phrasing.",
    countries: {
      BR: "Vivid colour, big energetic type, playful meme-aware humour, casual Brazilian Portuguese. Spanish cues or stiff copy read wrong.",
      MX: "Rich colour, hand-painted energy, wordplay in Mexican Spanish. Sombrero-and-cactus clichés and Spain's vosotros read foreign.",
      AR: "Wry, clever, culturally knowing copy with voseo, expressive design. Neutral dubbed-style Spanish or Spain's phrasing reads foreign.",
      CO: "Bright, warm and courteous, optimistic colour, real local places. Another country's slang or Spain's phrasing reads foreign.",
      CL: "Clean, practical and dry-witted, clear offer, local landscape or city. Another country's slang reads imported.",
      PE: "Warm, proud of local food, craft and place, rich colour, clear offer. Generic Andean souvenir art reads touristy.",
    },
  },
};
