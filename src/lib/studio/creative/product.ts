// What is being advertised, read from the product's stored facts (ADR-0047).
// Pure string work: no model call, no guess beyond the words given. It
// decides the product's type, what must never change in a picture of it,
// and whether a hand may hold it. Unknown stays "other".
import type { ProductType } from "./recipes";

export type ProductFacts = {
  name: string;
  category?: string | null;
  description?: string | null;
  benefits?: readonly string[] | null;
};

export type ProductUnderstanding = {
  type: ProductType;
  /** A thing you can photograph (not software or a service). */
  physical: boolean;
  /** What a picture must keep exactly as in the photo. */
  keep: readonly string[];
  /** A hand may hold it without hiding or dwarfing it. */
  handHeld: boolean;
  /** Its label or pack carries printed words. */
  labelled: boolean;
};

const TYPES: readonly { type: ProductType; re: RegExp }[] = [
  {
    type: "software",
    re: /\b(?:app|software|saas|platform|dashboard|plugin|extension|api|tool for)\b/i,
  },
  {
    type: "service",
    re: /\b(?:service|services|consult\w*|agency|clinic|salon|studio session|class(?:es)?|course|coaching|treatment|repair|cleaning|delivery service|booking|appointment|membership|subscription box)\b/i,
  },
  { type: "shoe", re: /\b(?:shoes?|sneakers?|trainers?|boots?|sandals?|heels|loafers?)\b/i },
  {
    type: "apparel",
    re: /\b(?:t-?shirts?|tees?|shirts?|hoodies?|dress(?:es)?|jackets?|coats?|jeans|trousers|pants|skirts?|knitwear|sweaters?|abaya|kurta|scarf|scarves|hats?|caps?|socks|leggings|apparel|clothing)\b/i,
  },
  {
    type: "jewellery",
    re: /\b(?:rings?|necklaces?|bracelets?|earrings?|pendants?|jewell?ery|watch(?:es)?)\b/i,
  },
  {
    type: "device",
    re: /\b(?:phone|headphones?|earbuds?|speaker|laptop|tablet|camera|charger|power bank|gadget|device|smart \w+|keyboard|mouse|console|drone|appliance|blender|kettle)\b/i,
  },
  {
    type: "cosmetic",
    re: /\b(?:lipstick|mascara|eyeliner|foundation|concealer|blush|palette|nail polish|lip gloss|compact)\b/i,
  },
  {
    type: "bottle",
    re: /\b(?:serum|perfume|fragrance|parfum|cologne|oil|shampoo|conditioner|lotion|toner|essence|mist|spray|bottle|dropper|wine|spirits?|gin|vodka|whisk(?:e)?y)\b/i,
  },
  { type: "can", re: /\b(?:cans|canned|tin can|drink can|energy drink|soda)\b/i },
  { type: "jar", re: /\b(?:cream|balm|moisturi[sz]er|mask|jar|candle|scrub|butter|honey|jam)\b/i },
  {
    type: "drink",
    re: /\b(?:coffee|tea|juice|smoothie|latte|matcha|kombucha|beer|water|drink|beverage)\b/i,
  },
  {
    type: "food",
    re: /\b(?:snack|chocolate|cookies?|cake|bread|pizza|burger|meal|sauce|spice|granola|cereal|chips|nuts|dates|sweets|dessert|food)\b/i,
  },
  { type: "pouch", re: /\b(?:pouch|sachet|refill pack|bag of)\b/i },
  { type: "box", re: /\b(?:box|kit|set|bundle|gift set|package|carton)\b/i },
  {
    type: "furniture",
    re: /\b(?:chair|sofa|table|desk|lamp|bed|mattress|shelf|rug|cushion|furniture|decor)\b/i,
  },
];

const NOT_PHYSICAL: readonly ProductType[] = ["software", "service"];
const HAND_HELD: readonly ProductType[] = [
  "bottle",
  "jar",
  "box",
  "pouch",
  "can",
  "jewellery",
  "device",
  "food",
  "drink",
  "cosmetic",
  "shoe",
];
const PACKAGED: readonly ProductType[] = ["bottle", "jar", "box", "pouch", "can", "cosmetic"];

/** Product type from the stored words: category first, then name, then description. */
export function productType(facts: ProductFacts): ProductType {
  for (const text of [facts.category, facts.name, facts.description]) {
    if (!text) continue;
    const hit = TYPES.find((t) => t.re.test(text));
    if (hit) return hit.type;
  }
  return "other";
}

export function understandProduct(
  facts: ProductFacts | null | undefined,
): ProductUnderstanding | null {
  if (!facts?.name?.trim()) return null;
  const type = productType(facts);
  const physical = !NOT_PHYSICAL.includes(type);
  const labelled = PACKAGED.includes(type);
  const keep = physical
    ? [
        "its exact shape and proportions",
        "its exact colours and materials",
        ...(labelled ? ["every word, the layout and the logo on its label or pack"] : []),
        ...(type === "bottle" || type === "jar" ? ["the cap, pump or lid exactly as it is"] : []),
        ...(type === "apparel" || type === "shoe"
          ? ["the cut, stitching, fabric and any logo"]
          : []),
        ...(type === "device" ? ["every button, port, screen edge and logo"] : []),
        ...(type === "jewellery" ? ["the metal, stones and setting"] : []),
        "no added parts, features or variants",
      ]
    : [];
  return { type, physical, keep, handHeld: HAND_HELD.includes(type), labelled };
}

/** One line a picture or clip prompt carries so the product is never redesigned. */
export function identityLine(name: string, product: ProductUnderstanding | null): string {
  if (!product?.physical) return "";
  return `PRODUCT IDENTITY — ${name} must look exactly like its photo: ${product.keep.join("; ")}. Never redesign, relabel, recolour or swap it.`;
}
