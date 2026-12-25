// "This or that": a person taps the post they like better, a few times, and
// the winners become the brand's picture styles. Pure and free: no model call,
// and nothing is saved until the person presses the button at the end.

import { TEMPLATE_STYLES, type PictureStyleId } from "@/lib/brand-look/picture-styles";

export type StylePair = readonly [PictureStyleId, PictureStyleId];

export type StyleGame = {
  /** Every pair still to come is known, so the length never surprises anyone. */
  round: "first" | "final" | "done";
  pairs: readonly StylePair[];
  index: number;
  /** Winners of the first round, in the order they won. */
  first: readonly PictureStyleId[];
  /** Winners of the final round. */
  final: readonly PictureStyleId[];
};

export const FIRST_ROUND_PAIRS = 6;
/** How many styles the game ends with at most. */
export const GAME_STYLES = 3;

/** Small seeded random numbers, so a game can be replayed in a test. */
function random(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function shuffled<T>(items: readonly T[], next: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Each pair is one style that suits the brand against one that may surprise it. */
export function startStyleGame(suited: readonly PictureStyleId[], seed: number): StyleGame {
  const next = random(seed);
  const all = TEMPLATE_STYLES.map((s) => s.id);
  const likely = shuffled(
    all.filter((id) => suited.includes(id)),
    next,
  );
  const rest = shuffled(
    all.filter((id) => !suited.includes(id)),
    next,
  );
  const pool = [...likely, ...rest];
  const left = pool.slice(0, FIRST_ROUND_PAIRS);
  const right = pool.slice(FIRST_ROUND_PAIRS, FIRST_ROUND_PAIRS * 2);
  const pairs = left.map((id, i): StylePair => (next() < 0.5 ? [id, right[i]] : [right[i], id]));
  return { round: "first", pairs, index: 0, first: [], final: [] };
}

/** One tap. `null` means "neither". */
export function chooseStyle(game: StyleGame, id: PictureStyleId | null): StyleGame {
  const pair = game.pairs[game.index];
  if (game.round === "done" || !pair) return game;
  const won = id && pair.includes(id) ? [id] : [];
  const first = game.round === "first" ? [...game.first, ...won] : game.first;
  const final = game.round === "final" ? [...game.final, ...won] : game.final;
  if (game.index + 1 < game.pairs.length) {
    return { ...game, first, final, index: game.index + 1 };
  }
  if (game.round === "first" && first.length > GAME_STYLES) {
    const pairs: StylePair[] = [];
    for (let i = 0; i + 1 < first.length; i += 2) pairs.push([first[i], first[i + 1]]);
    // An odd winner out goes through without playing.
    const through = first.length % 2 ? [first[first.length - 1]] : [];
    return { round: "final", pairs, index: 0, first, final: through };
  }
  return { ...game, round: "done", first, final, index: game.pairs.length };
}

/** The styles the person's taps ended with: finalists first, never padded. */
export function gameStyles(game: StyleGame): PictureStyleId[] {
  const out = [...new Set([...game.final, ...game.first])];
  return (game.final.length ? [...new Set(game.final)] : out).slice(0, GAME_STYLES);
}

/** 0..1 through the whole game. The first round is two thirds of it. */
export function gameProgress(game: StyleGame): number {
  if (game.round === "done") return 1;
  const part = game.pairs.length ? game.index / game.pairs.length : 0;
  return game.round === "first" ? part * (2 / 3) : 2 / 3 + part / 3;
}
