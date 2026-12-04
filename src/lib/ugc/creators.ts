// Ready-made creators for Creator (UGC) video ads. Pure and browser-safe.
//
// A creator is a written persona, not a photo of a real person: the video
// model draws the same described person every time (`creatorPrompt`), and the
// picker shows a drawn portrait (`CreatorPortrait`) built from `portrait`.
// The brand's own people (Inspo → Media, "Person") are offered beside these
// and sent as a reference photo instead.
//
// Ids are stored on briefs and on the brand look (`look.video.creator`):
// add creators, never rename or remove an id.

import { CREATOR_PHOTO_IDS } from "./creator-photos";
import type { CreatorAge, CreatorVibe, SettingId } from "./options";

export type HairStyle = "short" | "long" | "bun" | "curly" | "buzz" | "bob" | "wavy" | "covered";

export type CreatorPortraitTraits = {
  skin: string;
  hair: string;
  hairStyle: HairStyle;
  top: string;
  backdrop: string;
  beard?: boolean;
  glasses?: boolean;
};

export type StockCreator = {
  id: string;
  name: string;
  gender: "woman" | "man";
  age: Exclude<CreatorAge, "any">;
  vibe: CreatorVibe;
  setting: SettingId;
  /** One short line shown under the name. */
  tagline: string;
  /** How the person looks, written for the video model. Never a real person. */
  look: string;
  /** Topics this creator fits; used only to suggest, never to refuse. */
  tags: readonly string[];
  portrait: CreatorPortraitTraits;
  /** The market group this persona is written for (Round 10); absent: `CREATOR_MARKETS`. */
  region?: CreatorRegion;
  /** Languages they speak on camera, as creator language ids (options.ts); first is the main one. */
  languages?: readonly string[];
  /** How they talk, for the script writer. Written persona only. */
  speakingStyle?: string;
};

/** Market groups (Round 10, T6). Ids are stored nowhere yet but treat them as append-only. */
export type CreatorRegion =
  | "us"
  | "europe"
  | "gulf"
  | "levant"
  | "egypt"
  | "south-asia"
  | "southeast-asia"
  | "east-asia"
  | "africa"
  | "latam"
  | "global";

export const STOCK_CREATORS: readonly StockCreator[] = [
  {
    id: "maya",
    name: "Maya",
    gender: "woman",
    age: "25-34",
    vibe: "friendly",
    setting: "bathroom",
    tagline: "Skincare routines, honest takes",
    look: "light-medium skin, shoulder-length wavy brown hair, soft natural makeup, cream knit top",
    tags: ["beauty", "skincare", "cosmetic", "wellness", "self-care", "fashion"],
    portrait: {
      skin: "#e8b896",
      hair: "#5a3a22",
      hairStyle: "wavy",
      top: "#efe4d2",
      backdrop: "#f6dccf",
    },
  },
  {
    id: "jordan",
    name: "Jordan",
    gender: "man",
    age: "25-34",
    vibe: "hype",
    setting: "gym",
    tagline: "Training, supplements, energy",
    look: "deep brown skin, short fade haircut, athletic build, fitted black training t-shirt",
    tags: ["fitness", "gym", "supplement", "sport", "nutrition", "energy", "health"],
    portrait: {
      skin: "#7a4a2c",
      hair: "#1b1410",
      hairStyle: "buzz",
      top: "#1f2328",
      backdrop: "#dfe7c9",
    },
  },
  {
    id: "priya",
    name: "Priya",
    gender: "woman",
    age: "25-34",
    vibe: "expert",
    setting: "office",
    tagline: "Explains tools in plain words",
    look: "medium-brown skin, long straight black hair tied back, thin gold hoop earrings, navy blazer over a white tee",
    tags: ["saas", "software", "app", "tech", "b2b", "productivity", "finance", "education"],
    portrait: {
      skin: "#b07a52",
      hair: "#16110e",
      hairStyle: "long",
      top: "#27344f",
      backdrop: "#dbe3f3",
    },
  },
  {
    id: "lucas",
    name: "Lucas",
    gender: "man",
    age: "25-34",
    vibe: "relatable",
    setting: "home",
    tagline: "Everyday finds, no hype",
    look: "fair skin, short tousled light-brown hair, light stubble, grey crew-neck sweatshirt",
    tags: ["home", "gadget", "tech", "lifestyle", "coffee", "food", "ecommerce"],
    portrait: {
      skin: "#f0c9a8",
      hair: "#8a6440",
      hairStyle: "short",
      top: "#9aa0a6",
      backdrop: "#e7e2da",
      beard: true,
    },
  },
  {
    id: "amara",
    name: "Amara",
    gender: "woman",
    age: "18-24",
    vibe: "hype",
    setting: "bedroom",
    tagline: "Gen Z energy, fast hooks",
    look: "dark brown skin, voluminous natural curly hair, small nose ring, bright oversized yellow hoodie",
    tags: ["fashion", "beauty", "student", "gen z", "music", "app", "snack", "drink"],
    portrait: {
      skin: "#5e3a24",
      hair: "#120d0a",
      hairStyle: "curly",
      top: "#f2c94c",
      backdrop: "#f9e3ef",
    },
  },
  {
    id: "daniel",
    name: "Daniel",
    gender: "man",
    age: "35-44",
    vibe: "expert",
    setting: "office",
    tagline: "Founder-style, straight to the point",
    look: "light-olive skin, short dark hair with grey at the temples, neat short beard, light-blue oxford shirt",
    tags: ["b2b", "saas", "finance", "consulting", "agency", "software", "business", "marketing"],
    portrait: {
      skin: "#d9a982",
      hair: "#2a221d",
      hairStyle: "short",
      top: "#a9c4e6",
      backdrop: "#e4e9ef",
      beard: true,
    },
  },
  {
    id: "sofia",
    name: "Sofia",
    gender: "woman",
    age: "35-44",
    vibe: "calm",
    setting: "kitchen",
    tagline: "Busy-parent shortcuts",
    look: "warm olive skin, dark brown hair in a loose low bun, minimal makeup, sage-green linen shirt",
    tags: ["parent", "family", "kids", "food", "kitchen", "home", "baby", "cleaning"],
    portrait: {
      skin: "#c99a74",
      hair: "#3b2618",
      hairStyle: "bun",
      top: "#a9bfa2",
      backdrop: "#efe7da",
    },
  },
  {
    id: "kenji",
    name: "Kenji",
    gender: "man",
    age: "18-24",
    vibe: "friendly",
    setting: "bedroom",
    tagline: "Gaming setups and gadgets",
    look: "light skin with warm undertone, straight black hair with a medium fringe, round glasses, dark green zip hoodie",
    tags: ["tech", "gaming", "gadget", "app", "student", "audio", "software"],
    portrait: {
      skin: "#ecc7a0",
      hair: "#14110f",
      hairStyle: "short",
      top: "#2f4a3a",
      backdrop: "#dde4f0",
      glasses: true,
    },
  },
  {
    id: "leila",
    name: "Leila",
    gender: "woman",
    age: "25-34",
    vibe: "calm",
    setting: "home",
    tagline: "Modest style, thoughtful reviews",
    look: "medium skin, wearing a soft dusty-pink headscarf, light natural makeup, beige long-sleeve top",
    tags: ["fashion", "beauty", "modest", "skincare", "home", "lifestyle", "food"],
    portrait: {
      skin: "#c48e66",
      hair: "#d8a7a6",
      hairStyle: "covered",
      top: "#e2d3bf",
      backdrop: "#f3e3e1",
    },
  },
  {
    id: "marcus",
    name: "Marcus",
    gender: "man",
    age: "45-60",
    vibe: "calm",
    setting: "outdoors",
    tagline: "Trustworthy, been-there advice",
    look: "deep brown skin, closely cropped grey hair, short grey beard, olive field jacket over a white tee",
    tags: ["outdoor", "health", "finance", "insurance", "travel", "auto", "tools", "garden"],
    portrait: {
      skin: "#6b4128",
      hair: "#b9b4ad",
      hairStyle: "buzz",
      top: "#6d7448",
      backdrop: "#e3e8d6",
      beard: true,
    },
  },
  {
    id: "elena",
    name: "Elena",
    gender: "woman",
    age: "45-60",
    vibe: "friendly",
    setting: "kitchen",
    tagline: "Warm, real-life recommendations",
    look: "fair skin, chin-length silver-blonde bob, small pearl earrings, soft lavender cardigan",
    tags: ["health", "wellness", "food", "home", "skincare", "supplement", "travel", "garden"],
    portrait: {
      skin: "#f1cfb3",
      hair: "#d9cbb0",
      hairStyle: "bob",
      top: "#c8b6dd",
      backdrop: "#efe8f5",
    },
  },
  {
    id: "noah",
    name: "Noah",
    gender: "man",
    age: "25-34",
    vibe: "relatable",
    setting: "car",
    tagline: "On-the-go, quick verdicts",
    look: "light-medium skin, short curly dark hair, clean-shaven, white t-shirt under an open denim shirt",
    tags: ["auto", "travel", "app", "drink", "snack", "audio", "insurance", "ecommerce"],
    portrait: {
      skin: "#d6a47d",
      hair: "#2a1d14",
      hairStyle: "curly",
      top: "#7b9cc4",
      backdrop: "#e5ecf3",
    },
  },
  {
    id: "zara",
    name: "Zara",
    gender: "woman",
    age: "18-24",
    vibe: "relatable",
    setting: "bedroom",
    tagline: "Unboxings and first reactions",
    look: "light skin with freckles, long straight copper-red hair, simple silver necklace, white ribbed tank under a light cardigan",
    tags: ["fashion", "beauty", "student", "jewelry", "ecommerce", "gift", "stationery"],
    portrait: {
      skin: "#f3d2b8",
      hair: "#b0532a",
      hairStyle: "long",
      top: "#f3eee6",
      backdrop: "#f7e1d6",
    },
  },
  {
    id: "omar",
    name: "Omar",
    gender: "man",
    age: "35-44",
    vibe: "friendly",
    setting: "kitchen",
    tagline: "Food, coffee and home cooking",
    look: "medium-brown skin, short black hair, full neatly trimmed black beard, rust-orange apron over a grey tee",
    tags: ["food", "coffee", "restaurant", "kitchen", "cooking", "drink", "local"],
    portrait: {
      skin: "#a8724c",
      hair: "#16110d",
      hairStyle: "short",
      top: "#c2683a",
      backdrop: "#f4e4d4",
      beard: true,
    },
  },
  {
    id: "chloe",
    name: "Chloe",
    gender: "woman",
    age: "25-34",
    vibe: "hype",
    setting: "gym",
    tagline: "Workouts, wellness, routines",
    look: "light skin, blonde hair in a high ponytail, light-grey sports top, small earbuds around her neck",
    tags: ["fitness", "wellness", "supplement", "sport", "nutrition", "drink", "health"],
    portrait: {
      skin: "#f2cdb0",
      hair: "#e0c27a",
      hairStyle: "bun",
      top: "#c9ced4",
      backdrop: "#e2f0e6",
    },
  },
  {
    id: "ravi",
    name: "Ravi",
    gender: "man",
    age: "25-34",
    vibe: "expert",
    setting: "office",
    tagline: "Money and productivity tips",
    look: "medium-brown skin, neat short black hair side-parted, clean-shaven, thin black-framed glasses, charcoal polo shirt",
    tags: ["finance", "fintech", "saas", "education", "productivity", "b2b", "app", "insurance"],
    portrait: {
      skin: "#a26f48",
      hair: "#110d0b",
      hairStyle: "short",
      top: "#3d4247",
      backdrop: "#dfe6ec",
      glasses: true,
    },
  },
  {
    id: "grace",
    name: "Grace",
    gender: "woman",
    age: "35-44",
    vibe: "expert",
    setting: "home",
    tagline: "Clinic-calm, evidence first",
    look: "deep brown skin, short natural coily hair, small stud earrings, crisp white shirt",
    tags: [
      "health",
      "clinic",
      "wellness",
      "skincare",
      "supplement",
      "dental",
      "medical",
      "education",
    ],
    portrait: {
      skin: "#5a3622",
      hair: "#0f0b09",
      hairStyle: "curly",
      top: "#f5f5f2",
      backdrop: "#e0eef0",
    },
  },
  {
    id: "theo",
    name: "Theo",
    gender: "man",
    age: "18-24",
    vibe: "hype",
    setting: "outdoors",
    tagline: "Streetwear and sneakers",
    look: "light-olive skin, wavy medium-length dark-blond hair, small silver chain, oversized black graphic-free hoodie",
    tags: ["fashion", "streetwear", "sneaker", "student", "music", "drink", "gen z"],
    portrait: {
      skin: "#e3b48c",
      hair: "#9c7a45",
      hairStyle: "wavy",
      top: "#24262a",
      backdrop: "#ece4f4",
    },
  },
  {
    id: "hana",
    name: "Hana",
    gender: "woman",
    age: "25-34",
    vibe: "calm",
    setting: "home",
    tagline: "Minimal, aesthetic home life",
    look: "fair skin, glossy straight black bob with a blunt fringe, minimal makeup, oatmeal oversized sweater",
    tags: ["home", "decor", "candle", "lifestyle", "tea", "stationery", "skincare", "fashion"],
    portrait: {
      skin: "#f1d1b6",
      hair: "#121011",
      hairStyle: "bob",
      top: "#d9cbb2",
      backdrop: "#f1ece4",
    },
  },
  {
    id: "sam",
    name: "Sam",
    gender: "man",
    age: "35-44",
    vibe: "relatable",
    setting: "home",
    tagline: "Dad-life, honest product tests",
    look: "fair skin, short receding light-brown hair, friendly crow's-feet smile, flannel shirt in muted blue check",
    tags: ["parent", "family", "home", "tools", "pet", "garden", "cleaning", "auto"],
    portrait: {
      skin: "#eec3a0",
      hair: "#7d5b3c",
      hairStyle: "short",
      top: "#5c7593",
      backdrop: "#e8e4dc",
      beard: true,
    },
  },
  {
    id: "isabel",
    name: "Isabel",
    gender: "woman",
    age: "25-34",
    vibe: "friendly",
    setting: "outdoors",
    tagline: "Travel, pets and outdoor days",
    look: "tan skin, long dark-brown hair in a loose braid, light freckles, rust-coloured utility jacket",
    tags: ["travel", "pet", "outdoor", "drink", "snack", "camera", "sport"],
    portrait: {
      skin: "#cf9a6e",
      hair: "#3a2416",
      hairStyle: "long",
      top: "#b4643a",
      backdrop: "#f3e6d4",
    },
  },
  {
    id: "ade",
    name: "Ade",
    gender: "man",
    age: "25-34",
    vibe: "friendly",
    setting: "home",
    tagline: "Grooming and self-care for men",
    look: "deep brown skin, short twists, well-groomed short beard, cream crew-neck sweater",
    tags: ["grooming", "skincare", "beauty", "fashion", "fragrance", "wellness", "self-care"],
    portrait: {
      skin: "#583420",
      hair: "#0d0a08",
      hairStyle: "curly",
      top: "#ece2cf",
      backdrop: "#efe6d8",
      beard: true,
    },
  },
  {
    id: "nina",
    name: "Nina",
    gender: "woman",
    age: "45-60",
    vibe: "expert",
    setting: "office",
    tagline: "Seasoned, credible, clear",
    look: "light skin, shoulder-length grey-brown hair, tortoiseshell glasses, structured camel blazer",
    tags: [
      "b2b",
      "finance",
      "consulting",
      "education",
      "health",
      "real estate",
      "insurance",
      "legal",
    ],
    portrait: {
      skin: "#ecc6a8",
      hair: "#8d7f72",
      hairStyle: "bob",
      top: "#b98c5a",
      backdrop: "#ece6dc",
      glasses: true,
    },
  },
  {
    id: "mateo",
    name: "Mateo",
    gender: "man",
    age: "18-24",
    vibe: "relatable",
    setting: "kitchen",
    tagline: "Student budget, real reviews",
    look: "tan skin, messy short dark-brown hair, light moustache, faded red t-shirt",
    tags: ["student", "food", "snack", "drink", "app", "gaming", "budget", "ecommerce"],
    portrait: {
      skin: "#c58f63",
      hair: "#2b1c12",
      hairStyle: "short",
      top: "#c0504d",
      backdrop: "#f2e1dc",
    },
  },
  // Round 10 (T6): original, fictional personas for each market group, drawn
  // portraits only (no photos until a paid, quoted portrait run).
  {
    id: "khalid",
    name: "Khalid",
    gender: "man",
    age: "35-44",
    vibe: "expert",
    setting: "car",
    tagline: "Gulf reviews, calm and exact",
    look: "warm medium-brown skin, neatly trimmed black beard, crisp white thobe with a white ghutra headdress held by a black agal",
    tags: ["auto", "fragrance", "oud", "tech", "gadget", "real estate", "finance", "coffee"],
    region: "gulf",
    languages: ["ar", "en"],
    speakingStyle:
      "Gulf Arabic, measured and polite, a few English product words as people say them",
    portrait: {
      skin: "#b07850",
      hair: "#f4f4f2",
      hairStyle: "covered",
      top: "#f7f7f5",
      backdrop: "#e9e4d8",
      beard: true,
    },
  },
  {
    id: "noura",
    name: "Noura",
    gender: "woman",
    age: "25-34",
    vibe: "friendly",
    setting: "home",
    tagline: "Modest fashion and beauty, Gulf style",
    look: "light-medium skin, soft natural makeup, a black abaya with a deep navy shayla headscarf framing her face, small gold earrings",
    tags: ["fashion", "modest", "beauty", "fragrance", "abaya", "skincare", "lifestyle", "food"],
    region: "gulf",
    languages: ["ar", "en"],
    speakingStyle: "Khaleeji Arabic, warm and quick, says what she likes and why",
    portrait: {
      skin: "#d6a57e",
      hair: "#1d2438",
      hairStyle: "covered",
      top: "#16161a",
      backdrop: "#efe3dc",
    },
  },
  {
    id: "rami",
    name: "Rami",
    gender: "man",
    age: "25-34",
    vibe: "relatable",
    setting: "kitchen",
    tagline: "Levant food and everyday finds",
    look: "light-olive skin, short wavy dark-brown hair, light stubble, olive-green overshirt over a white tee",
    tags: ["food", "restaurant", "coffee", "kitchen", "cooking", "snack", "local", "home"],
    region: "levant",
    languages: ["ar", "en", "fr"],
    speakingStyle: "Levantine Arabic with easy humour, mixes in a French or English word",
    portrait: {
      skin: "#dcb08a",
      hair: "#3b2a1e",
      hairStyle: "wavy",
      top: "#6b7448",
      backdrop: "#f0e8d9",
      beard: true,
    },
  },
  {
    id: "yara",
    name: "Yara",
    gender: "woman",
    age: "25-34",
    vibe: "hype",
    setting: "bathroom",
    tagline: "Beauty finds, Beirut energy",
    look: "light-olive skin, long glossy dark-brown waves, bold brows, gold hoop earrings, black fitted top",
    tags: ["beauty", "skincare", "cosmetic", "fashion", "hair", "self-care", "fragrance"],
    region: "levant",
    languages: ["ar", "fr", "en"],
    speakingStyle: "Lebanese Arabic, expressive, switches to French for a punchline",
    portrait: {
      skin: "#d9aa82",
      hair: "#2c1d14",
      hairStyle: "wavy",
      top: "#1c1c1e",
      backdrop: "#f7dfe0",
    },
  },
  {
    id: "mostafa",
    name: "Mostafa",
    gender: "man",
    age: "18-24",
    vibe: "hype",
    setting: "bedroom",
    tagline: "Cairo gadgets and street-price verdicts",
    look: "medium-brown skin, short black curly hair faded at the sides, thin moustache, navy track jacket",
    tags: ["tech", "gadget", "phone", "gaming", "student", "budget", "app", "ecommerce"],
    region: "egypt",
    languages: ["ar", "en"],
    speakingStyle: "Egyptian Arabic, fast and funny, talks about value for money",
    portrait: {
      skin: "#a87650",
      hair: "#120e0b",
      hairStyle: "curly",
      top: "#22304f",
      backdrop: "#e3e8f2",
    },
  },
  {
    id: "salma",
    name: "Salma",
    gender: "woman",
    age: "35-44",
    vibe: "friendly",
    setting: "kitchen",
    tagline: "Family kitchen, honest tips",
    look: "medium skin, warm smile, a light beige hijab, rose-pink long-sleeve blouse",
    tags: ["food", "family", "parent", "home", "cleaning", "kitchen", "cooking", "health"],
    region: "egypt",
    languages: ["ar"],
    speakingStyle: "Egyptian Arabic like a trusted older sister, practical and kind",
    portrait: {
      skin: "#c08b62",
      hair: "#dccbb0",
      hairStyle: "covered",
      top: "#d99aa5",
      backdrop: "#f5e6d8",
    },
  },
  {
    id: "bilal",
    name: "Bilal",
    gender: "man",
    age: "25-34",
    vibe: "relatable",
    setting: "home",
    tagline: "Lahore everyday picks, no drama",
    look: "medium-brown skin, short side-swept black hair, neat full black beard, plain white cotton kurta",
    tags: ["tech", "fashion", "food", "family", "budget", "phone", "ecommerce", "grooming"],
    region: "south-asia",
    languages: ["ur", "ur-Latn", "en"],
    speakingStyle: "Everyday Urdu with English words as Pakistanis use them, relaxed and direct",
    portrait: {
      skin: "#a36f47",
      hair: "#100c0a",
      hairStyle: "short",
      top: "#f4f2ec",
      backdrop: "#e4eadf",
      beard: true,
    },
  },
  {
    id: "ananya",
    name: "Ananya",
    gender: "woman",
    age: "18-24",
    vibe: "friendly",
    setting: "bedroom",
    tagline: "Campus life, skincare on a budget",
    look: "medium-brown skin, long thick black hair in a side braid, small nose stud, mustard-yellow kurti top",
    tags: ["skincare", "beauty", "student", "fashion", "app", "snack", "budget", "self-care"],
    region: "south-asia",
    languages: ["hi", "en"],
    speakingStyle: "Hinglish, chatty and upbeat, like texting a friend",
    portrait: {
      skin: "#9e6a44",
      hair: "#110d0b",
      hairStyle: "long",
      top: "#d9a441",
      backdrop: "#f6e7d3",
    },
  },
  {
    id: "putri",
    name: "Putri",
    gender: "woman",
    age: "25-34",
    vibe: "calm",
    setting: "home",
    tagline: "Modest style and home finds",
    look: "light-tan skin, soft makeup, a dusty-lilac pashmina hijab, cream long-sleeve tunic",
    tags: ["modest", "fashion", "beauty", "skincare", "home", "food", "lifestyle", "parent"],
    region: "southeast-asia",
    languages: ["id", "ms"],
    speakingStyle: "Casual Bahasa, gentle and clear, says 'kak' to her viewers",
    portrait: {
      skin: "#d3a47b",
      hair: "#b9a3c4",
      hairStyle: "covered",
      top: "#ede3d0",
      backdrop: "#eee6f2",
    },
  },
  {
    id: "minh",
    name: "Minh",
    gender: "man",
    age: "25-34",
    vibe: "expert",
    setting: "office",
    tagline: "Apps and gadgets, explained fast",
    look: "light-tan skin, short straight black hair with a textured fringe, thin silver-framed glasses, black crew-neck tee",
    tags: ["tech", "app", "saas", "gadget", "productivity", "finance", "gaming", "education"],
    region: "southeast-asia",
    languages: ["vi", "en"],
    speakingStyle: "Vietnamese, crisp and structured, one point at a time",
    portrait: {
      skin: "#e0b48c",
      hair: "#121012",
      hairStyle: "short",
      top: "#1e1f22",
      backdrop: "#e2e9ee",
      glasses: true,
    },
  },
  {
    id: "jiwoo",
    name: "Ji-woo",
    gender: "woman",
    age: "25-34",
    vibe: "calm",
    setting: "bathroom",
    tagline: "Vlog-style skincare, soft and slow",
    look: "fair skin with a dewy finish, straight dark-brown hair with see-through bangs, white oversized shirt",
    tags: ["skincare", "beauty", "cosmetic", "self-care", "wellness", "home", "stationery"],
    region: "east-asia",
    languages: ["ko", "en"],
    speakingStyle: "Korean, soft-spoken vlog voice, shows rather than sells",
    portrait: {
      skin: "#f3d6c0",
      hair: "#2a1c16",
      hairStyle: "long",
      top: "#f6f5f1",
      backdrop: "#f4ebe6",
    },
  },
  {
    id: "wei",
    name: "Wei",
    gender: "man",
    age: "35-44",
    vibe: "expert",
    setting: "office",
    tagline: "Tech specs without the jargon",
    look: "light skin with warm undertone, short neat black hair, clean-shaven, grey merino sweater over a collared shirt",
    tags: ["tech", "gadget", "saas", "b2b", "finance", "productivity", "auto", "education"],
    region: "east-asia",
    languages: ["zh", "en"],
    speakingStyle: "Mandarin, precise and calm, compares before he recommends",
    portrait: {
      skin: "#eccaa8",
      hair: "#0f0d0d",
      hairStyle: "short",
      top: "#8a8f96",
      backdrop: "#e6e9ec",
    },
  },
  {
    id: "chidi",
    name: "Chidi",
    gender: "man",
    age: "25-34",
    vibe: "hype",
    setting: "outdoors",
    tagline: "Lagos street energy, real reactions",
    look: "deep brown skin, short high-top fade, small gold stud earring, bright green and white patterned shirt",
    tags: ["fashion", "food", "music", "drink", "phone", "fintech", "app", "snack"],
    region: "africa",
    languages: ["en"],
    speakingStyle: "Nigerian English with a little Pidgin, loud, warm and funny",
    portrait: {
      skin: "#4f2e1c",
      hair: "#0c0907",
      hairStyle: "buzz",
      top: "#2f9e5a",
      backdrop: "#f4eccd",
    },
  },
  {
    id: "wanjiru",
    name: "Wanjiru",
    gender: "woman",
    age: "35-44",
    vibe: "expert",
    setting: "office",
    tagline: "Small-business money, plainly",
    look: "dark brown skin, short natural hair, beaded earrings, burnt-orange blazer over a black top",
    tags: ["finance", "fintech", "b2b", "education", "saas", "insurance", "consulting", "health"],
    region: "africa",
    languages: ["en"],
    speakingStyle: "Kenyan English, steady and encouraging, one practical tip at a time",
    portrait: {
      skin: "#5b3622",
      hair: "#0e0a08",
      hairStyle: "curly",
      top: "#c45a24",
      backdrop: "#ece4d6",
    },
  },
  {
    id: "camila",
    name: "Camila",
    gender: "woman",
    age: "25-34",
    vibe: "hype",
    setting: "outdoors",
    tagline: "Brazilian humour, beach-day finds",
    look: "tan skin, long curly honey-brown hair, light freckles, bright coral sundress strap top",
    tags: ["beauty", "fashion", "drink", "travel", "fitness", "snack", "sun", "hair"],
    region: "latam",
    languages: ["pt", "es"],
    speakingStyle: "Brazilian Portuguese, playful skits, big reactions",
    portrait: {
      skin: "#c99168",
      hair: "#8a5a32",
      hairStyle: "curly",
      top: "#f07a68",
      backdrop: "#fde7d6",
    },
  },
  {
    id: "diego",
    name: "Diego",
    gender: "man",
    age: "35-44",
    vibe: "friendly",
    setting: "kitchen",
    tagline: "Family food and home, CDMX style",
    look: "medium-tan skin, short dark hair, full dark moustache, denim shirt with rolled sleeves",
    tags: ["food", "family", "home", "parent", "coffee", "restaurant", "tools", "local"],
    region: "latam",
    languages: ["es"],
    speakingStyle: "Mexican Spanish, warm and unhurried, like a neighbour's tip",
    portrait: {
      skin: "#b8835a",
      hair: "#1a120c",
      hairStyle: "short",
      top: "#4f6f99",
      backdrop: "#f3e5d2",
      beard: true,
    },
  },
  {
    id: "lena",
    name: "Lena",
    gender: "woman",
    age: "35-44",
    vibe: "calm",
    setting: "home",
    tagline: "Sustainable home, no fuss",
    look: "fair skin, straight ash-blonde shoulder-length hair, no makeup look, grey-green wool cardigan",
    tags: ["home", "eco", "sustainable", "cleaning", "parent", "decor", "garden", "wellness"],
    region: "europe",
    languages: ["de", "en"],
    speakingStyle: "German, plain and thorough, says what it does and what it doesn't",
    portrait: {
      skin: "#f1d0b6",
      hair: "#c3ad84",
      hairStyle: "bob",
      top: "#7d8f7a",
      backdrop: "#eaeae2",
    },
  },
];

/** The market and languages of the original creators (before Round 10 added them inline). */
const CREATOR_MARKETS: Record<string, { region: CreatorRegion; languages: readonly string[] }> = {
  maya: { region: "us", languages: ["en"] },
  jordan: { region: "us", languages: ["en"] },
  priya: { region: "south-asia", languages: ["en", "hi"] },
  lucas: { region: "europe", languages: ["en"] },
  amara: { region: "africa", languages: ["en"] },
  daniel: { region: "europe", languages: ["en"] },
  sofia: { region: "europe", languages: ["en", "es", "it"] },
  kenji: { region: "east-asia", languages: ["ja", "en"] },
  leila: { region: "gulf", languages: ["ar", "en"] },
  marcus: { region: "us", languages: ["en"] },
  elena: { region: "europe", languages: ["en"] },
  noah: { region: "us", languages: ["en"] },
  zara: { region: "global", languages: ["en"] },
  omar: { region: "levant", languages: ["ar", "en"] },
  chloe: { region: "us", languages: ["en"] },
  ravi: { region: "south-asia", languages: ["en", "hi"] },
  grace: { region: "africa", languages: ["en"] },
  theo: { region: "europe", languages: ["en"] },
  hana: { region: "east-asia", languages: ["ja", "ko", "en"] },
  sam: { region: "us", languages: ["en"] },
  isabel: { region: "latam", languages: ["es", "pt", "en"] },
  ade: { region: "africa", languages: ["en"] },
  nina: { region: "europe", languages: ["en"] },
  mateo: { region: "latam", languages: ["es", "en"] },
};

/** A creator's market group. */
export function creatorRegion(c: StockCreator): CreatorRegion {
  return c.region ?? CREATOR_MARKETS[c.id]?.region ?? "global";
}

/** The languages a creator speaks on camera (creator language ids), main one first. */
export function creatorLanguages(c: StockCreator): readonly string[] {
  return c.languages ?? CREATOR_MARKETS[c.id]?.languages ?? ["en"];
}

const REGION_COUNTRIES: Record<Exclude<CreatorRegion, "global">, readonly string[]> = {
  us: ["US", "CA"],
  europe: [
    "GB",
    "IE",
    "DE",
    "AT",
    "CH",
    "FR",
    "BE",
    "NL",
    "LU",
    "ES",
    "PT",
    "IT",
    "SE",
    "NO",
    "DK",
    "FI",
    "IS",
    "PL",
    "CZ",
    "SK",
    "HU",
    "RO",
    "BG",
    "GR",
    "HR",
    "SI",
    "EE",
    "LV",
    "LT",
    "UA",
  ],
  gulf: ["SA", "AE", "KW", "QA", "BH", "OM"],
  levant: ["LB", "JO", "SY", "PS", "IQ"],
  egypt: ["EG", "LY", "SD"],
  "south-asia": ["PK", "IN", "BD", "LK", "NP"],
  "southeast-asia": ["ID", "MY", "SG", "PH", "VN", "TH", "BN"],
  "east-asia": ["JP", "KR", "CN", "TW", "HK"],
  africa: ["NG", "KE", "ZA", "GH", "ET", "TZ", "UG", "RW", "SN", "CI", "CM", "MA", "DZ", "TN"],
  latam: ["MX", "BR", "AR", "CO", "CL", "PE", "EC", "VE", "UY", "PY", "BO", "CR", "PA", "DO", "GT"],
};

/** The market group of an ISO country code, or null. */
export function regionForCountry(country: string | null | undefined): CreatorRegion | null {
  const code = (country ?? "").trim().toUpperCase();
  if (!code) return null;
  for (const [region, list] of Object.entries(REGION_COUNTRIES))
    if (list.includes(code)) return region as CreatorRegion;
  return null;
}

export const STOCK_CREATOR_IDS = STOCK_CREATORS.map((c) => c.id) as [string, ...string[]];

/** The creator's generated photo under /public, or null when it has none yet. */
export function creatorPhotoPath(id: string): string | null {
  return CREATOR_PHOTO_IDS.includes(id) ? `creators/${id}.jpg` : null;
}

/** Ready-made creators with a photo first, then the drawn ones, each in catalogue order. */
export function creatorsInOrder(list: readonly StockCreator[] = STOCK_CREATORS): StockCreator[] {
  return [...list].sort(
    (a, b) => Number(!!creatorPhotoPath(b.id)) - Number(!!creatorPhotoPath(a.id)),
  );
}

export function stockCreator(id: string | null | undefined): StockCreator | null {
  if (!id) return null;
  return STOCK_CREATORS.find((c) => c.id === id) ?? null;
}

/** The creator line for the video model: one described person, kept the same. */
export function creatorPrompt(c: StockCreator): string {
  const who = c.gender === "woman" ? "woman" : "man";
  return `${c.name}, a ${who} aged ${c.age.replace("-", " to ")}: ${c.look}.`;
}

export type CreatorFilter = "suggested" | "all" | "woman" | "man";

export function filterCreators(
  list: readonly StockCreator[],
  filter: CreatorFilter,
  query: string,
  suggested: readonly string[] = [],
): StockCreator[] {
  const q = query.trim().toLowerCase();
  const byFilter =
    filter === "suggested"
      ? suggested.map((id) => list.find((c) => c.id === id)).filter((c): c is StockCreator => !!c)
      : filter === "all"
        ? [...list]
        : list.filter((c) => c.gender === filter);
  if (!q) return byFilter;
  return byFilter.filter((c) =>
    [c.name, c.tagline, c.look, c.vibe, c.age, ...c.tags].some((s) => s.toLowerCase().includes(q)),
  );
}

export type BrandProfile = {
  industry?: string | null;
  audience?: string | null;
  audienceTags?: readonly string[] | null;
  /** Product names and categories from the Brand DNA catalogue. */
  products?: readonly string[] | null;
  /** The brand's country (ISO 3166 alpha-2), e.g. from its site's domain. */
  country?: string | null;
  /** The brief's creator language id (options.ts), e.g. "ar". */
  language?: string | null;
};

const AGE_HINTS: Array<[RegExp, StockCreator["age"]]> = [
  [/\b(gen ?z|students?|teens?|college|university|young adults?)\b/i, "18-24"],
  [/\b(millennials?|young professionals?|new parents?)\b/i, "25-34"],
  [/\b(parents?|moms?|mums?|dads?|families|managers?|founders?)\b/i, "35-44"],
  [/\b(retirees?|seniors?|over ?50|50\+|boomers?|grandparents?)\b/i, "45-60"],
];

/**
 * Creators that fit the brand, best first: topic words from the industry,
 * audience and products, plus age and gender hints in the audience. Pure
 * string work, no model call. Returns at most `limit` ids, only ones with a
 * real match.
 */
export function suggestCreators(profile: BrandProfile, limit = 6): string[] {
  const text = [
    profile.industry ?? "",
    profile.audience ?? "",
    ...(profile.audienceTags ?? []),
    ...(profile.products ?? []),
  ]
    .join(" ")
    .toLowerCase();
  const region = regionForCountry(profile.country);
  // English is spoken by nearly every creator, so it says nothing about who fits.
  const language = profile.language && profile.language !== "en" ? profile.language : null;
  if (!text.trim() && !region && !language) return [];
  const audience = `${profile.audience ?? ""} ${(profile.audienceTags ?? []).join(" ")}`;
  const ages = AGE_HINTS.filter(([re]) => re.test(audience)).map(([, age]) => age);
  const women = /\b(women|woman|female|moms?|mums?|her)\b/i.test(audience);
  const men = /\b(men|man|male|dads?|his)\b/i.test(audience);

  const scored = STOCK_CREATORS.map((c, index) => {
    let score = 0;
    for (const tag of c.tags) if (text.includes(tag)) score += 3;
    if (ages.includes(c.age)) score += 2;
    if (women && !men && c.gender === "woman") score += 2;
    if (men && !women && c.gender === "man") score += 2;
    // The brand's own market and language: a Riyadh brand meets Gulf creators first.
    if (region && creatorRegion(c) === region) score += 3;
    if (language && creatorLanguages(c).includes(language)) score += 4;
    return { id: c.id, score, index };
  })
    .filter((s) => s.score >= 3)
    // Among relevant creators, the ones with a real photo come first.
    .map((s) => ({ ...s, rank: s.score + (creatorPhotoPath(s.id) ? 3 : 0) }))
    .sort((a, b) => b.rank - a.rank || a.index - b.index);
  return scored.slice(0, limit).map((s) => s.id);
}

/** The brand's fixed creator, as stored on `look.video.creator`. */
export type BrandCreatorRef = { id?: string; personAssetId?: string; name?: string };

export function sameCreator(
  a: BrandCreatorRef | null | undefined,
  b: BrandCreatorRef | null | undefined,
): boolean {
  if (!a || !b) return false;
  if (a.id && b.id) return a.id === b.id;
  if (a.personAssetId && b.personAssetId) return a.personAssetId === b.personAssetId;
  return false;
}

/* ── Photos of original people ─────────────────────────────────────────── */

export type CreatorPhotoInput = {
  gender: "woman" | "man" | "person";
  age: Exclude<CreatorAge, "any"> | "any";
  /** How they look, in plain words. */
  look: string;
  /** Where they are (a SETTINGS prompt), or "" for a lived-in home. */
  place: string;
};

/**
 * The image prompt for a creator's photo: a natural phone selfie of an
 * original, fictional person, like a frame from a Reel. Used by the staff
 * script for the ready-made creators and by "Create your own creator".
 */
export function creatorPhotoPrompt(c: CreatorPhotoInput): string {
  const age = c.age === "any" ? "" : ` aged ${c.age.replace("-", " to ")}`;
  return [
    `Candid vertical smartphone photo of an original, fictional everyday content creator: a ${c.gender}${age}, ${c.look.trim().replace(/\.$/, "")}.`,
    `They are in ${c.place || "a lived-in home"}, holding the phone at arm's length and talking to its front camera mid-sentence, relaxed and natural, a small genuine smile.`,
    "Head and shoulders framing, face centred in the upper half, eyes to the lens.",
    "Looks like a real frame from an Instagram Reel or TikTok: natural window light, true-to-life colour, real skin texture with pores, no retouching, no heavy makeup, slight phone-camera softness, background softly out of focus.",
    "Not a celebrity and not resembling any real, identifiable person. No text, captions, logos, watermarks, stickers or props with brand names. Nothing in their hands.",
  ].join(" ");
}

const LOOKALIKE =
  /\b(looks?\s+like|lookalike|look-alike|resembl\w*|celebrit\w*|famous|impersonat\w*|deepfake|same face as|twin of)\b/i;

/** Why a description can't become a creator, or null. A creator is never someone real. */
export function customCreatorProblem(name: string, look: string): string | null {
  if (!name.trim()) return "Give your creator a name.";
  if (look.trim().length < 12) return "Describe how they look in a few words.";
  if (LOOKALIKE.test(`${name} ${look}`))
    return "Describe an original person. Creators can't look like a real or famous person.";
  return null;
}
