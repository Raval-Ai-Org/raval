// Round 10, Phase 0: the pure half of the quality ledger. Which writing
// system a piece's words use, so the bad rate can be read per script (an
// Arabic headline drawn by the image model fails differently from a Latin one).

export const SCRIPTS = [
  "latin",
  "arabic",
  "hebrew",
  "cyrillic",
  "greek",
  "devanagari",
  "bengali",
  "tamil",
  "thai",
  "cjk",
  "hangul",
  "other",
] as const;
export type Script = (typeof SCRIPTS)[number];

const RANGES: ReadonlyArray<[Script, RegExp]> = [
  ["arabic", /[\u{600}-\u{6FF}\u{750}-\u{77F}\u{8A0}-\u{8FF}\u{FB50}-\u{FDFF}\u{FE70}-\u{FEFF}]/gu],
  ["hebrew", /[\u{590}-\u{5FF}\u{FB1D}-\u{FB4F}]/gu],
  ["cyrillic", /[\u{400}-\u{4FF}\u{500}-\u{52F}]/gu],
  ["greek", /[\u{370}-\u{3FF}\u{1F00}-\u{1FFF}]/gu],
  // Whole Unicode blocks by code point; the block's combining marks are meant.
  // eslint-disable-next-line no-misleading-character-class
  ["devanagari", /[\u{900}-\u{97F}\u{A8E0}-\u{A8FF}]/gu],
  ["bengali", /[\u{980}-\u{9FF}]/gu],
  ["tamil", /[\u{B80}-\u{BFF}]/gu],
  ["thai", /[\u{E00}-\u{E7F}]/gu],
  ["hangul", /[\u{AC00}-\u{D7AF}\u{1100}-\u{11FF}\u{3130}-\u{318F}]/gu],
  ["cjk", /[\u{3040}-\u{30FF}\u{3400}-\u{4DBF}\u{4E00}-\u{9FFF}\u{F900}-\u{FAFF}]/gu],
  ["latin", /[A-Za-z\u{C0}-\u{24F}\u{1E00}-\u{1EFF}]/gu],
];

/**
 * The script most of the letters belong to, or null when there are no
 * letters (a word-free picture). Mixed Arabic + English counts as Arabic
 * once a third of the letters are Arabic: that is the hard part to draw.
 */
export function scriptOf(text: string | null | undefined): Script | null {
  if (!text) return null;
  const counts = new Map<Script, number>();
  let total = 0;
  for (const [script, re] of RANGES) {
    const n = text.match(re)?.length ?? 0;
    if (n) {
      counts.set(script, n);
      total += n;
    }
  }
  if (!total) {
    return /\p{L}/u.test(text) ? "other" : null;
  }
  const nonLatin = [...counts.entries()]
    .filter(([s]) => s !== "latin")
    .sort((a, b) => b[1] - a[1])[0];
  if (nonLatin && nonLatin[1] / total >= 1 / 3) return nonLatin[0];
  return "latin";
}

export type QualityVerdict = "good" | "weak" | "bad" | "unreviewed";

/** The same rule the admin report uses (admin_quality), for tests and the lab. */
export function qualityVerdict(args: {
  score: number | null;
  hard: boolean;
  reviewed: boolean;
  less?: boolean;
  quickRedo?: boolean;
}): QualityVerdict {
  if (args.hard || args.less || args.quickRedo || (args.score !== null && args.score < 5.5))
    return "bad";
  if (args.score !== null && args.score < 7) return "weak";
  if (args.score === null && !args.reviewed) return "unreviewed";
  return "good";
}
