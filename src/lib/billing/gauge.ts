// What the credits gauge says and how Mox feels about it. Pure: the numbers
// come from the wallet, the words and the mood follow from them.

import { creditsOf } from "./catalog";
import type { WalletTone } from "./present";

/** Mox's filmed moods (public/brand/mox/moods, scripts/mox-moods.py). */
export type MoxMoodName = "full" | "calm" | "wow" | "low" | "empty";

/** From this share of the month's credits up, Mox is full of energy. */
export const FULL_FROM = 0.75;

export type GaugeInput = {
  /** Ledger units left and in a month (`walletView`). */
  credits: number;
  allowance: number;
  shown: number;
  fill: number;
  tone: WalletTone;
  /** What the thing being set up would take, in ledger units. */
  preview?: { credits?: number; label: string } | null;
};

export type GaugeView = {
  mood: MoxMoodName;
  tone: WalletTone;
  /** 0..1 that stays lit, and where the slice it would take ends. */
  fill: number;
  takeTo: number | null;
  /** The big number, and the quiet line under it. */
  number: number;
  line: string;
  /** Shown as a chip while something is being set up. */
  cost: string | null;
  short: boolean;
};

export function gaugeView(input: GaugeInput): GaugeView {
  const { credits, allowance, shown, fill, tone, preview } = input;
  if (preview) {
    const cost = preview.credits;
    const short = cost !== undefined && cost > credits;
    // With more than a month's credits the ring stays full until a price
    // really brings the balance under it.
    const after =
      cost === undefined || allowance <= 0
        ? fill * 0.75
        : Math.min(fill, Math.max(0, (credits - cost) / allowance));
    return {
      mood: short ? "low" : "wow",
      tone: short ? "empty" : tone,
      fill: short ? 0 : after,
      takeTo: fill,
      number: shown,
      line:
        cost === undefined
          ? "credits left"
          : short
            ? "Not enough credits"
            : `${creditsOf(credits - cost).toLocaleString("en-US")} left after`,
      cost: preview.label,
      short,
    };
  }
  const month = creditsOf(allowance);
  return {
    mood: tone === "empty" ? "empty" : tone === "low" ? "low" : fill >= FULL_FROM ? "full" : "calm",
    tone,
    fill,
    takeTo: null,
    number: shown,
    line:
      tone === "empty"
        ? "Get more credits"
        : tone === "low"
          ? "Running low"
          : month > 0 && shown <= month
            ? `of ${month.toLocaleString("en-US")} credits`
            : "credits left",
    cost: null,
    short: false,
  };
}
