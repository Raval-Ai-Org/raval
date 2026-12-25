// copy-qa.ts — the free copy review every Studio piece and every written
// brief passes before anything is drawn (pure, no model call). It catches the
// words that make a post read as generic AI copy and on-picture text too long
// to read on a phone. A miss earns one more take with the reason; it never
// fails a piece: after the one retry the draft is kept as it is.
//
// The retry is paid, so a word is only a miss when it is used as a cliché.
// "Seamless gutters" and "unlock the bike" are plain descriptions.
import type { StudioJobOutput } from "./jobs";

/** "unlock" used as a figure of speech, not of a door, phone or bike. */
export const UNLOCK =
  /\bunlock(?:ing)?\b(?!\s+(?:(?:your|the|any|a|every|each)\s+)?(?:\w+\s+)?(?:phones?|doors?|bikes?|cars?|scooters?|gates?|sims?|devices?|screens?|apps?|lockers?|safes?|levels?)\b)/i;

/** "seamless" used as praise, not of a thing that really has no seams. */
export const SEAMLESS =
  /\bseamless(?:ly)?\b(?!\s+(?:\w+\s+){0,2}(?:gutters?|leggings?|bras?|underwear|briefs|tights|socks|tops?|tees?|shirts?|shorts|knits?|knitwear|garments?|activewear|pipes?|tub(?:e|es|ing)|steel|floors?|flooring|backdrops?|wallpapers?|patterns?|textures?|loops?)\b)/i;

type Phrase = {
  label: string;
  /** Always a cliché: one is enough. */
  sure?: RegExp;
  /** Could be literal: counts only next to another hit in the same text. */
  maybe?: RegExp;
};

const PHRASES: Phrase[] = [
  {
    label: "elevate",
    sure: /\belevat(?:e|es|ing)\s+(?:your|the way|every|any)\b(?!\s+(?:\w+\s+)?(?:feet|foot|legs?|arms?|knees?|heels?|ankles?|head)\b)/i,
    maybe: /\belevate\b/i,
  },
  {
    label: "unlock",
    sure: /\bunlock(?:s|ing)?\s+(?:\w+\s+){0,3}(?:potential|best|power|secrets?|growth|success|possibilities|creativity|confidence|future)\b/i,
    maybe: UNLOCK,
  },
  { label: "game-changer", sure: /\bgame[- ]changers?\b/i },
  {
    label: "seamless",
    sure: /\bseamless\s+(?:\w+\s+)?(?:experiences?|integrations?|journeys?|workflows?)\b|\bseamlessly\s+(?:blend|integrat|connect|combin)/i,
    maybe: SEAMLESS,
  },
  {
    label: "in today's",
    sure: /\bin today's\s+(?:[\w-]+\s+){0,3}(?:world|market|marketplace|landscape|economy|age|era)\b/i,
  },
  {
    label: "fast-paced",
    sure: /\bfast-paced\s+(?:\w+\s+)?(?:world|life|lives|lifestyle)\b/i,
    maybe: /\bfast-paced\b/i,
  },
  { label: "look no further", sure: /\blook no (?:further|more)\b/i },
  {
    label: "take it to the next level",
    sure: /\btak(?:e|es|ing)\s+(?:it|(?:your|our|the)\s+(?:\w+\s+){1,3})\s*to the next level\b/i,
  },
  { label: "revolutionize", sure: /\brevolutioni[sz](?:e|es|ed|ing)\b/i },
  {
    label: "unleash",
    sure: /\bunleash(?:es|ing)?\s+(?:\w+\s+){0,3}(?:potential|power|creativity|best|beauty|inner)\b/i,
    maybe: /\bunleash(?:ing)?\b/i,
  },
  { label: "delve", sure: /\bdelv(?:e|es|ing)\b/i },
  {
    label: "embark",
    sure: /\bembark(?:ing)?\s+on\s+(?:\w+\s+){1,3}(?:journey|adventure)\b/i,
    maybe: /\bembark(?:ing)?\b/i,
  },
  {
    label: "tapestry",
    sure: /\b(?:rich|vibrant|intricate)\s+tapestry of\b/i,
    maybe: /\btapestry\b/i,
  },
  { label: "synergy", sure: /\bsynergy\b/i },
  { label: "cutting-edge", sure: /\bcutting-edge\b/i },
  { label: "world-class", sure: /\bworld-class\b/i },
  {
    label: "one-stop",
    sure: /\bone-stop[\s-]+(?:shop|solution|destination)\b/i,
    maybe: /\bone-stop\b/i,
  },
  { label: "are you looking for", sure: /\bare you looking for\b/i },
  { label: "we've got you covered", sure: /\bwe've got you covered\b/i },
  { label: "say goodbye to", sure: /\bsay goodbye to\b/i },

  // Other languages: only set phrases that are never literal.
  { label: "al siguiente nivel", sure: /\blleva(?:r|mos)?\s+(?:\S+\s+){1,4}al siguiente nivel/i },
  {
    label: "en el mundo acelerado de hoy",
    sure: /en el (?:mundo acelerado|acelerado mundo) de hoy/i,
  },
  { label: "desbloquea tu potencial", sure: /desbloquea (?:tu|su|todo tu) potencial/i },
  { label: "no busques más", sure: /no busques? más(?=\s*(?:[.,:;!]|$))/im },
  { label: "auf das nächste Level", sure: /auf(?:s| das) nächste level/i },
  {
    label: "in der heutigen schnelllebigen Welt",
    sure: /in der heutigen,? schnelllebigen (?:welt|zeit)/i,
  },
  {
    label: "entfessle dein Potenzial",
    sure: /entfess(?:le|eln sie) (?:dein|ihr)(?:e|es|en)? (?:\S+ )?poten[tz]ial/i,
  },
  { label: "إلى المستوى التالي", sure: /[إا]لى المستوى التالي/ },
  { label: "في عالم اليوم سريع", sure: /في عالم اليوم (?:ال)?(?:سريع|متسارع)/ },
  { label: "أطلق العنان", sure: /[أا]طلق(?:ي|وا)? العنان ل/ },
  { label: "آج کی تیز رفتار دنیا", sure: /آج کی تیز رفتار دنیا/ },
  { label: "اگلے درجے پر لے", sure: /اگلے درجے پر لے/ },
];

type Hit = { label: string; sure: boolean };

function hitsIn(text: string): Hit[] {
  const plain = (text ?? "")
    .normalize("NFC")
    .replace(/[’]/g, "'")
    // Arabic short vowels change no word here.
    .replace(/[\u064B-\u0652]/g, "");
  return PHRASES.flatMap<Hit>(({ label, sure, maybe }) =>
    sure?.test(plain)
      ? [{ label, sure: true }]
      : maybe?.test(plain)
        ? [{ label, sure: false }]
        : [],
  );
}

/** The hits that count: a word that may be literal needs a second one beside it. */
function clichesOf(hits: Hit[]): string[] {
  return hits.filter((h) => h.sure || hits.length > 1).map((h) => h.label);
}

/** The generic phrases in a piece of text, at most four. */
export function genericPhrases(text: string): string[] {
  return clichesOf(hitsIn(text)).slice(0, 4);
}

const words = (s: string | undefined) => (s ?? "").trim().split(/\s+/).filter(Boolean).length;

/** Most words a picture's main line may have, readable at a glance. */
export const ON_PICTURE_MAX_WORDS = 12;

/**
 * What a finished draft's copy gets wrong, as one sentence the writer can fix,
 * or null. Captions, slides, Story frames, scripts, ads and on-picture text.
 */
export function copyIssue(
  output: StudioJobOutput,
  /** The person's own words: a phrase they wrote themselves is theirs to keep. */
  theirs = "",
): string | null {
  const own = new Set(hitsIn(theirs).map((h) => h.label));
  const ad = output.adOnImage;
  const script = output.script;
  const texts = [
    output.onImageText,
    ...(output.onImageLines ?? []),
    ...(output.variants ?? []).map((v) => v.body),
    ...(output.slides ?? []).flatMap((s) => [s.heading, s.body]),
    ...(output.story?.frames ?? []).flatMap((f) => [f.heading, f.body]),
    ...(output.ads ?? []).flatMap((a) => [a.primaryText, a.headline, a.description]),
    ...(ad ? [ad.headline, ad.support, ad.badge, ...(ad.points ?? [])] : []),
    ...(script
      ? [script.hook, ...(script.beats ?? []).flatMap((b) => [b.voiceover, b.onScreen]), script.cta]
      : []),
    script?.caption,
  ].filter((t): t is string => typeof t === "string" && t.length > 0);
  const found = [
    ...new Set(texts.flatMap((t) => clichesOf(hitsIn(t).filter((h) => !own.has(h.label))))),
  ].slice(0, 6);
  if (found.length)
    return `The copy reads as generic AI marketing (${found.join(", ")}). Say the brand's real, specific point in plain words instead.`;
  if (words(output.onImageText) > ON_PICTURE_MAX_WORDS)
    return `The words on the picture are too long to read on a phone (${words(output.onImageText)} words). Keep the main line to ${ON_PICTURE_MAX_WORDS} words or fewer.`;
  return null;
}
