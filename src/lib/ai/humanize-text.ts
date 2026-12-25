// humanize-text.ts — strips the em/en-dash "AI voice" tell from generated
// prose. Pure, no server import, so every AI-facing surface can share it: the
// gateways apply it to every generation call's output (src/lib/ai/run.server.ts,
// llmText in src/lib/ai-gateway.server.ts), and src/lib/studio/humanize.ts
// re-exports it for Studio's existing StudioJobOutput walker.
//
// Prevention is the primary defense (system prompts forbid the em dash); this
// is the safety net for whatever slips through anyway. It must never change a
// fact, so a dash that joins two ends of a range (days, dates, times, prices,
// numbers) becomes a plain hyphen, never a comma.

/* ───────────────────────────── day and month names ───────────────────────────── */

/** Languages by script, so a dash only ever looks up the names it could join. */
const NAME_LOCALES: [RegExp, string][] = [
  [
    /\p{Script=Latin}/u,
    "en de fr es pt it nl sv da nb fi pl cs sk hu ro hr sl uz tr az vi id ms fil sw ca eu gl et lv lt sq",
  ],
  [/\p{Script=Cyrillic}/u, "ru uk bg sr kk"],
  [/\p{Script=Arabic}/u, "ar fa ur ps"],
  [/./u, "el he hi bn pa gu mr ta te ml kn si ne th am ja ko zh ka hy"],
];
/** Written without spaces between words, so a name may touch the word before it. */
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u;

type Names = { days: string[]; months: string[] };
const nameCache = new Map<string, Names>();

const fold = (text: string) =>
  text
    .toLowerCase()
    .replace(/[أإآ]/g, "ا")
    .replace(/\u200f|\u200e/g, "");

/** One language's own day and month names, from the runtime (read once, when needed). */
function calendarNames(locale: string): Names {
  const known = nameCache.get(locale);
  if (known) return known;
  const days = new Set<string>(locale === "en" ? ["tues", "weds", "thur", "thurs"] : []);
  const months = new Set<string>(locale === "en" ? ["sept"] : []);
  const base = { timeZone: "UTC", calendar: "gregory" } as const;
  // With a day beside it a month may be written in another case ("5 grudnia").
  const formats = [
    new Intl.DateTimeFormat(locale, { ...base, weekday: "long", month: "long", day: "numeric" }),
    new Intl.DateTimeFormat(locale, { ...base, weekday: "short", month: "short", day: "numeric" }),
    new Intl.DateTimeFormat(locale, { ...base, month: "long" }),
  ];
  // Seven days from Monday 1 January 2024, then the first of every other month.
  for (let i = 0; i < 18; i++) {
    const date = new Date(i < 7 ? Date.UTC(2024, 0, 1 + i) : Date.UTC(2024, i - 6, 1));
    for (const part of formats.flatMap((format) => format.formatToParts(date))) {
      if (part.type !== "weekday" && part.type !== "month") continue;
      const name = fold(part.value).replace(/\.$/, "");
      if (name.length < 2 || /^\p{Nd}+$/u.test(name)) continue;
      (part.type === "weekday" ? days : months).add(name);
    }
  }
  const found = { days: [...days], months: [...months] };
  nameCache.set(locale, found);
  return found;
}

const endsWithName = (text: string, list: string[]) =>
  list.some((name) => {
    const at = text.length - name.length;
    return (
      text.endsWith(name) && (at === 0 || UNSPACED.test(name) || !/\p{L}/u.test(text[at - 1] ?? ""))
    );
  });
const startsWithName = (text: string, list: string[]) =>
  list.some(
    (name) =>
      text.startsWith(name) &&
      (UNSPACED.test(name) || /^(?:s?(?![\p{L}\p{M}]))/u.test(text.slice(name.length))),
  );

/** "Mon – Fri", "5 Dec – 10 Dec", "Dec 5, 2025 – Jan 3", both in the same language. */
function joinsDates(left: string, right: string): boolean {
  const l = fold(left).replace(/\.$/, "");
  const r = fold(right);
  const near = /[\p{L}\p{M}]+(?=[^\p{L}\p{M}]*$)/u.exec(l)?.[0];
  if (!near) return false;
  const locales = NAME_LOCALES.find(([script]) => script.test(near))?.[1].split(" ") ?? [];
  // "Mondays – Fridays"; "Mon 9 am – Fri 5 pm" (a time on both sides).
  const singular = l.replace(/(?<=\p{L})s$/u, "");
  const timed = /^\p{L}+\.?\s+\p{Nd}/u.test(r)
    ? l.replace(/\s+\p{Nd}{1,2}(?:[.:]\p{Nd}{2})?\s?(?:am|pm|uhr|h)?$/u, "")
    : l;
  const monthBefore = l
    .replace(/,?\s*(?:de\s+)?(?:19|20)\p{Nd}{2}$/u, "")
    .replace(/\s*\p{Nd}{1,2}(?:st|nd|rd|th)?$/u, "");
  const monthAfter = r.replace(
    /^\p{Nd}{1,2}(?:st|nd|rd|th|\.|º|er)?\s*(?:de\s+|of\s+|d['’])?/u,
    "",
  );
  return locales.some((locale) => {
    const { days, months } = calendarNames(locale);
    return (
      ([l, singular, timed].some((text) => endsWithName(text, days)) && startsWithName(r, days)) ||
      (endsWithName(monthBefore, months) && startsWithName(monthAfter, months))
    );
  });
}

/* ──────────────────────────── numbers, times, prices ──────────────────────────── */

const ZEROS = [0x30, 0x660, 0x6f0, 0x966, 0x9e6, 0xe50, 0xff10];
const NUMBER = "\\p{Nd}+(?:[.,:٫٬]\\p{Nd}+)*";
const LEFT_NUMBER = new RegExp(
  `(?:^|[^\\p{Nd}])(?:(\\p{Sc}|\\p{L}{1,12}\\.?)\\s?)?([-+]?${NUMBER})\\s?(\\p{Sc}|%|٪|°\\p{L}?|[ap]\\.m\\.|\\p{L}[\\p{L}\\p{M}]{0,11})?\\.?$`,
  "u",
);
const RIGHT_NUMBER = new RegExp(
  `^(?:(\\p{Sc}|\\p{L}{1,12}\\.?)\\s?)?([-+]?${NUMBER})\\s?(\\p{Sc}|%|٪|°\\p{L}?|[ap]\\.m\\.|\\p{L}[\\p{L}\\p{M}]{0,11})?`,
  "u",
);
const MERIDIEM = /^(?:am|pm|a\.m\.|p\.m\.|ص|م|صباحا|صباحًا|مساء|مساءً|uhr|h|hrs?|点|時|时|시)$/;
const NAMED_TIME = /^(?:noon|midday|midnight|late|close)(?![\p{L}\p{M}])/iu;
const NAMED_TIME_END = /(?:^|[^\p{L}])(?:noon|midday|midnight)$/iu;
const OPEN_END =
  /^(?:present|now|today|current|heute|hoy|presente|hoje|oggi|الآن|اليوم)\s*(?:$|[.,;:!?)\]"'\\])/iu;
const UNIT_FAMILIES = [
  "mg g kg lb lbs oz t",
  "mm cm m km mi ft in",
  "ml cl l",
  "s sec secs second seconds min mins minute minutes h hr hrs hour hours day days week weeks month months year years",
  "k m b bn",
  "st nd rd th",
].map((family) => family.split(" "));

function toNumber(text: string): number {
  const ascii = text.replace(/\p{Nd}/gu, (digit) => {
    const code = digit.codePointAt(0) ?? 0;
    const zero = ZEROS.find((z) => code >= z && code < z + 10);
    return zero == null ? "0" : String(code - zero);
  });
  return parseFloat(ascii.replace(/[.,٬](?=\p{Nd}{3}(?!\p{Nd}))/gu, "").replace(/[,٫:]/, "."));
}

function joinsNumbers(left: string, right: string, em: boolean): boolean {
  const l = LEFT_NUMBER.exec(left);
  const r = RIGHT_NUMBER.exec(right);
  const lUnit = (l?.[3] ?? "").toLowerCase();
  const isTime = (value: string, unit: string) => value.includes(":") || MERIDIEM.test(unit);
  if (l && isTime(l[2], lUnit) && NAMED_TIME.test(right)) return true;
  if (l && !lUnit && /^(?:19|20)\p{Nd}{2}$/u.test(l[2]) && OPEN_END.test(right)) return true;
  if (!r) return false;
  const rUnit = (r[3] ?? "").toLowerCase();
  if (NAMED_TIME_END.test(left)) return isTime(r[2], rUnit);
  if (!l) return false;

  const from = toNumber(l[2]);
  const to = toNumber(r[2]);
  const rPrefix = (r[1] ?? "").toLowerCase();
  // "£20 – £50", "AED 20 – AED 50", "Day 1 – Day 3": the same word or sign, going up.
  if (rPrefix) return rPrefix === (l[1] ?? "").toLowerCase() && to > from;

  const lTime = isTime(l[2], lUnit);
  const rTime = isTime(r[2], rUnit);
  if (lTime && rTime) return true;
  if (lUnit) {
    // "9 am – 3 spots left" and "Save 20% – 3 days only" are two statements.
    const related =
      lUnit === rUnit ||
      UNIT_FAMILIES.some((family) => family.includes(lUnit) && family.includes(rUnit));
    return related && (lUnit !== rUnit || to > from || !em);
  }
  // "Opens 10:00 – 3 spots left"
  if (lTime) return !rUnit && to <= 24;
  // "Since 2019 – 3 shops", but "2019 – 2024" and the season "2024 – 25".
  if (/^(?:19|20)\p{Nd}{2}$/u.test(l[2])) {
    return /^(?:19|20)\p{Nd}{2}$/u.test(r[2]) || to === (from % 100) + 1;
  }
  if (!em || (from <= 24 && to <= 24)) return true;
  // "Rated 4.9 — 300 reviews"
  return to > from && to <= from * 10;
}

/* ─────────────────────────────────── the pass ─────────────────────────────────── */

/** Far enough to read "10 de septiembre de 2026" on either side of a dash. */
const REACH = 40;
const ARABIC = /\p{Script=Arabic}/u;

export function humanizeText(input: string): string {
  if (!input || !/[—–]/.test(input)) return input;
  let s = input;
  // Minus signs: "Stored at –18°C" → "Stored at -18°C".
  s = s.replace(/(^|[\s("'“])–(?=\p{Nd})/gmu, "$1-");
  // Ranges: "2–4" → "2-4", "Mon – Fri" → "Mon - Fri", "£20 – £50" → "£20 - £50".
  s = s.replace(
    /([ \t]*)([—–])([ \t]*)(?=\S)/g,
    (whole, before: string, dash: string, after: string, at: number, text: string) => {
      const spaced = Boolean(before || after);
      // An unspaced en dash always joins; the compound rule below keeps it.
      if (!spaced && dash === "–") return whole;
      const left = text.slice(Math.max(0, at - REACH), at).replace(/^[\s\S]*\n/, "");
      const end = at + whole.length;
      const right = text.slice(end, end + REACH).replace(/\n[\s\S]*$/, "");
      if (!left) return whole;
      if (!joinsNumbers(left, right, dash === "—") && !joinsDates(left, right)) return whole;
      const bare = /\p{Nd}$/u.test(left) && /^\p{Nd}/u.test(right);
      return bare || !spaced ? "-" : " - ";
    },
  );
  // Attribution or list lead-ins at the start of a line: "— Maria" → "Maria".
  s = s.replace(/^([ \t>*]*)[—–]\s*/gm, "$1");
  // Trailing dashes at the end of a line.
  s = s.replace(/[ \t]*[—–][ \t]*$/gm, "");
  // A dash right before punctuation: "Good coffee —." → "Good coffee.".
  s = s.replace(/[ \t]*[—–][ \t]*([.!?;:,،؛؟])/g, "$1");
  // Clause breaks, with the comma of the script around them:
  // "not charity — quality control" → "not charity, quality control".
  const comma = (left: string, right: string) =>
    ARABIC.test(left) || ARABIC.test(right) ? "،" : ",";
  s = s.replace(
    /(\S)(?:[ \t]*—[ \t]*|[ \t]+–[ \t]+)(?=(\S))/g,
    (_, left: string, right: string) => `${left}${comma(left, right)} `,
  );
  // Unspaced en dash in a compound: "well–known" → "well-known".
  s = s.replace(/(\S)–(?=\S)/g, "$1-");
  // Anything left over.
  s = s.replace(/[—–]/g, ",");
  // Tidy punctuation the replacements can leave behind.
  s = s
    .replace(/([,،])\s*[,،]/g, "$1")
    .replace(/[,،]\s*([.!?;:؛؟])/g, "$1")
    .replace(/[ \t]{2,}/g, " ");
  return s;
}

/** Keys that hold data rather than prose — media/status fields, not copy. */
const SKIP_KEYS = new Set([
  "media",
  "partial",
  "warnings",
  "platform",
  "url",
  "urls",
  "href",
  "link",
  "id",
]);

/**
 * Recursively cleans every string value in a parsed JSON-ish structure
 * (object/array/primitive) — the shape every structured AI completion
 * returns. Used by the gateways so no per-call-site change is needed for a
 * new field to be covered; used by studio/humanize.ts for StudioJobOutput.
 */
export function humanizeDeep<T>(value: T): T {
  if (typeof value === "string") return humanizeText(value) as T;
  if (Array.isArray(value)) return value.map((item) => humanizeDeep(item)) as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = SKIP_KEYS.has(k) ? v : humanizeDeep(v);
    }
    return out as T;
  }
  return value;
}
