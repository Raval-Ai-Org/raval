// Which of the four brains stands under a chat reply. Plain word matching: the
// question counts most, the reply settles the rest, and Brand is the default
// (captions, posts, voice). No model call.
import type { BrainId } from "@/lib/brain/brain";

/** Listed in the order a tie is settled: the narrower subject first. */
const WORDS: [BrainId, RegExp][] = [
  ["competitors", /\b(competitors?|competition|competing|rivals?)\b/gi],
  [
    "audience",
    /\b(audiences?|customers?|buyers?|followers?|shoppers?|personas?|who (buys|follows))\b/gi,
  ],
  [
    "market",
    /\b(markets?|trends?|trending|season(al)?|holidays?|industry|news|january|february|march(?= \d)|april|june|july|august|september|october|november|december|new year|ramadan|eid|christmas|black friday)\b/gi,
  ],
  ["brand", /\b(brand (voice|dna|colou?rs?)|logo|tone|captions?|products?|website)\b/gi],
];

const count = (text: string, words: RegExp) => text.match(words)?.length ?? 0;

export function replyBrain(question: string, reply = ""): BrainId {
  let best: BrainId = "brand";
  let top = 0;
  for (const [brain, words] of WORDS) {
    // A word in the question outweighs any number of passing mentions.
    const score = count(question, words) * 100 + count(reply, words);
    if (score > top) {
      best = brain;
      top = score;
    }
  }
  return best;
}
