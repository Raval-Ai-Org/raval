// Brand check, half two: do the brand's pieces hold together? Pure. Reads the
// newest finished pieces as stored rows and lists what repeats or drifts. It
// only reports: nothing is stored, changed, held or sent to a model.
//
// The brand's fixed type, colours and carousel design repeat on purpose and
// are never reported. Few pieces mean no findings, never "all good".
import type { BrandLook } from "@/lib/brand-look/resolve";
import { STUDIO_FORMATS, studioTypeFromContent, type StudioType } from "@/lib/studio/formats";
import { CLICKABLE_PLATFORMS } from "@/lib/links/tracked";
import { openingLine } from "@/lib/studio/memory";
import { isNearDuplicateCopy, sameOpening } from "@/lib/studio/novelty";
import { usesWord, wrongScript } from "./piece";

export const CHECK_WINDOW_DAYS = 60;
export const MAX_PIECES = 30;
export const MIN_PIECES = 5;
const REPEAT_WINDOW = 8;
const REPEAT_LIMIT = 4;
const MIN_STYLE_SCORES = 5;
/** The picture review scores `style` from 0 to 10 (image-review.server.ts). */
const LOW_STYLE = 6;
const MIN_LINKLESS = 3;
/** Pieces before a format a person chose counts as missing. */
const MIN_FOR_GAP = 10;

/** One content_items row, with only the parts of `meta` the check reads. */
export type CheckRow = {
  id: string;
  title: string | null;
  body: string | null;
  kind: string | null;
  channel: string | null;
  status: string;
  created_at: string;
  studio_type?: string | null;
  group_id?: string | null;
  studio_state?: string | null;
  goal?: string | null;
  layout?: string | null;
  ad_format?: string | null;
  on_image_text?: string | null;
  slides?: unknown;
  frames?: unknown;
};

/** One piece: every network's copy of one post together. */
export type CheckPiece = {
  id: string;
  groupId: string | null;
  title: string;
  type: StudioType;
  goal: string | null;
  layout: string | null;
  adFormat: string | null;
  posts: { channel: string | null; body: string }[];
  drawn: string[];
};

export type BrandFindingCode =
  | "same_copy"
  | "same_opening"
  | "same_layout"
  | "off_look"
  | "language"
  | "banned_word"
  | "no_link"
  | "format_gap";

export type BrandFinding = {
  code: BrandFindingCode;
  message: string;
  /** Pieces to open, newest first. */
  items: { id: string; title: string }[];
};

export type BrandReport = {
  checked: number;
  /** False: too few pieces to say anything. */
  enough: boolean;
  findings: BrandFinding[];
};

function lines(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const part = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
    return [part.kicker, part.heading, part.body].filter(
      (t): t is string => typeof t === "string" && !!t.trim(),
    );
  });
}

/** The newest finished pieces, one per group, newest first. */
export function piecesFrom(rows: readonly CheckRow[], now: Date): CheckPiece[] {
  const since = now.getTime() - CHECK_WINDOW_DAYS * 86_400_000;
  const pieces = new Map<string, CheckPiece>();
  const sorted = [...rows].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  for (const row of sorted) {
    if (row.status === "rejected" || !(Date.parse(row.created_at) >= since)) continue;
    if (row.studio_state === "generating" || row.studio_state === "failed") continue;
    const type = studioTypeFromContent(row.kind, { studio_type: row.studio_type });
    if (type === "legacy") continue;
    const body = row.body?.trim() ?? "";
    const drawn = [row.on_image_text ?? "", ...lines(row.slides), ...lines(row.frames)].filter(
      Boolean,
    );
    if (!body && !drawn.length) continue;
    const key = row.group_id || row.id;
    const piece = pieces.get(key);
    if (piece) {
      piece.posts.push({ channel: row.channel, body });
      continue;
    }
    pieces.set(key, {
      id: row.id,
      groupId: row.group_id || null,
      title: row.title?.trim() || "Untitled",
      type,
      goal: row.goal ?? null,
      layout: row.layout ?? null,
      adFormat: row.ad_format ?? null,
      posts: [{ channel: row.channel, body }],
      drawn,
    });
  }
  return [...pieces.values()].slice(0, MAX_PIECES);
}

const copyOf = (piece: CheckPiece) =>
  (piece.posts[0]?.body ?? "").replace(/#[\p{L}\p{M}\p{N}_]+/gu, "").slice(0, 1_500);

/** Pieces that match at least one other piece. */
function matching(
  pieces: readonly CheckPiece[],
  same: (a: CheckPiece, b: CheckPiece) => boolean,
): CheckPiece[] {
  const hits = new Set<CheckPiece>();
  pieces.forEach((a, i) => {
    for (const b of pieces.slice(i + 1)) {
      if (same(a, b)) {
        hits.add(a);
        hits.add(b);
      }
    }
  });
  return pieces.filter((p) => hits.has(p));
}

/** The value most of the last few pieces share, when it is too many of them. */
function overused(
  pieces: readonly CheckPiece[],
  read: (p: CheckPiece) => string | null,
): { hits: CheckPiece[]; of: number } | null {
  const recent = pieces.filter((p) => read(p)).slice(0, REPEAT_WINDOW);
  for (const piece of recent) {
    const hits = recent.filter((p) => read(p) === read(piece));
    if (hits.length >= REPEAT_LIMIT) return { hits, of: recent.length };
  }
  return null;
}

const HAS_LINK = /https?:\/\/|www\.|\b[a-z0-9-]+\.[a-z]{2,}\/\S/i;
const POST_TYPES = new Set<StudioType>(["social", "image", "carousel", "video"]);
const SELLING_GOALS = new Set(["offer", "leads"]);

export function brandReport(args: {
  pieces: readonly CheckPiece[];
  look: Pick<BrandLook, "writing">;
  /** Final `style` scores of recent pictures, 0 to 10. */
  styleScores: readonly { groupId: string | null; score: number }[];
  /** Groups made from another piece ("Make more from this"): they repeat it on purpose. */
  reusedGroups: ReadonlySet<string>;
  hasWebsite: boolean;
  /** Formats a person chose for an Autopilot that has run long enough. */
  chosenFormats: readonly string[];
}): BrandReport {
  const { pieces } = args;
  const checked = pieces.length;
  if (checked < MIN_PIECES) return { checked, enough: false, findings: [] };

  const findings: BrandFinding[] = [];
  const add = (code: BrandFindingCode, hits: readonly CheckPiece[], message: string) =>
    findings.push({
      code,
      message,
      items: hits.slice(0, 6).map(({ id, title }) => ({ id, title })),
    });

  const { bannedWords, language } = args.look.writing;
  const banned = pieces.filter((p) => {
    const text = [...p.posts.map((post) => post.body), ...p.drawn]
      .join("\n")
      .replace(/https?:\/\/\S+/gi, " ");
    return (bannedWords ?? []).some((word) => usesWord(text, word));
  });
  if (banned.length)
    add(
      "banned_word",
      banned,
      banned.length === 1
        ? "1 piece uses a word your brand avoids"
        : `${banned.length} pieces use a word your brand avoids`,
    );

  const foreign = pieces.filter((p) => p.posts.some((post) => wrongScript(post.body, language)));
  if (foreign.length)
    add(
      "language",
      foreign,
      foreign.length === 1
        ? `1 piece isn't written in ${language}`
        : `${foreign.length} pieces aren't written in ${language}`,
    );

  const own = pieces.filter((p) => !p.groupId || !args.reusedGroups.has(p.groupId));
  const copies = matching(own, (a, b) => isNearDuplicateCopy(copyOf(a), copyOf(b)));
  if (copies.length) add("same_copy", copies, `${copies.length} pieces say almost the same thing`);
  const openings = matching(
    own.filter((p) => !copies.includes(p)),
    (a, b) => sameOpening(openingLine(copyOf(a)), openingLine(copyOf(b))),
  );
  if (openings.length)
    add("same_opening", openings, `${openings.length} pieces start almost the same way`);

  const layout = overused(pieces, (p) => (p.type === "ad" ? null : p.layout));
  if (layout)
    add(
      "same_layout",
      layout.hits,
      `${layout.hits.length} of your last ${layout.of} designed pictures use the same layout`,
    );
  const adLayout = overused(pieces, (p) => p.adFormat);
  if (adLayout)
    add(
      "same_layout",
      adLayout.hits,
      `${adLayout.hits.length} of your last ${adLayout.of} ads use the same layout`,
    );

  const scores = args.styleScores;
  if (scores.length >= MIN_STYLE_SCORES) {
    const average = scores.reduce((sum, s) => sum + s.score, 0) / scores.length;
    if (average < LOW_STYLE) {
      const low = new Set(scores.filter((s) => s.score < LOW_STYLE).map((s) => s.groupId));
      add(
        "off_look",
        pieces.filter((p) => p.groupId && low.has(p.groupId)),
        "Your recent pictures often don't match your brand's look",
      );
    }
  }

  if (args.hasWebsite) {
    // Only where a caption link can be clicked. An ad has its own link field.
    const selling = pieces.flatMap((piece) => {
      if (!POST_TYPES.has(piece.type) || !SELLING_GOALS.has(piece.goal ?? "")) return [];
      const posts = piece.posts.filter(
        (p) => p.channel && p.channel !== "pinterest" && CLICKABLE_PLATFORMS.has(p.channel),
      );
      return posts.length ? [{ piece, linked: posts.some((p) => HAS_LINK.test(p.body)) }] : [];
    });
    const missing = selling.filter((s) => !s.linked).map((s) => s.piece);
    if (missing.length >= MIN_LINKLESS)
      add(
        "no_link",
        missing,
        `${missing.length} of ${selling.length} posts that sell something have no link`,
      );
  }

  if (checked >= MIN_FOR_GAP) {
    const made = new Set<string>(pieces.map((p) => p.type));
    // Autopilot makes a text post with a picture where a network needs one.
    if (made.has("image")) made.add("social");
    const missing = args.chosenFormats.filter((f) => f in STUDIO_FORMATS && !made.has(f));
    if (missing.length)
      add(
        "format_gap",
        [],
        `You chose these formats for Autopilot, but none of your last ${checked} pieces use them: ${missing
          .map((f) => STUDIO_FORMATS[f as StudioType].label)
          .join(", ")}`,
      );
  }

  return { checked, enough: true, findings };
}
