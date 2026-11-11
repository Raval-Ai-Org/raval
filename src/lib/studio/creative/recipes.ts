// The Creative Director's recipe library (ADR-0047): light, camera, sets,
// colour grades and video moves as structured data, never one prompt blob.
// Pure and browser-safe.
//
// Ids are stored on posts (`meta.creative_direction`) and in a person's
// choice (`controls.creativeDirection`): add, never rename. Each entry is
// written in Mellox's own words. The techniques (one light setup named
// precisely, a lens and aperture instead of "professional photo", a real
// surface with at most two props, a colour grade named by its finish, one
// camera move per shot) were distilled from the sources listed in
// docs/studio/creative-knowledge.md; no prompt text was copied.

export type Mood =
  | "premium"
  | "luxury"
  | "bright"
  | "warm"
  | "bold"
  | "calm"
  | "natural"
  | "playful"
  | "dramatic"
  | "clean"
  | "cinematic"
  | "editorial";

/** What kind of thing is being advertised (creative/product.ts decides it). */
export type ProductType =
  | "bottle"
  | "jar"
  | "box"
  | "pouch"
  | "can"
  | "apparel"
  | "shoe"
  | "jewellery"
  | "device"
  | "food"
  | "drink"
  | "cosmetic"
  | "furniture"
  | "software"
  | "service"
  | "other";

export type Recipe = {
  id: string;
  /** Plain words for the Direction cards ("Golden hour"). */
  label: string;
  /** The fragment an image prompt gets. */
  image: string;
  /** The fragment a video clip gets, when it differs (light in motion, a move). */
  video?: string;
  moods: readonly Mood[];
  /** Product types it flatters; empty: any. */
  suits?: readonly ProductType[];
  /** Product types it is wrong for. */
  avoid?: readonly ProductType[];
  /** Needs a physical product in frame. */
  physical?: boolean;
};

/* ───────────── light ───────────── */
// The first six share their ids with the product hero's LIGHT_MOODS
// (product-hero/variety.ts), so a hero poster can take the director's light.

export const LIGHTING: readonly Recipe[] = [
  {
    id: "soft-daylight",
    label: "Soft daylight",
    image:
      "soft, even daylight from a large window to one side, a white bounce card opposite, gentle open shadows",
    video: "soft window daylight that stays constant through the clip, gentle open shadows",
    moods: ["natural", "calm", "clean", "editorial"],
  },
  {
    id: "golden-hour",
    label: "Golden hour",
    image:
      "warm low golden-hour sun raking from the side, long soft shadows, a warm rim tracing the subject's edge",
    video:
      "low golden-hour sun from the side; the warm rim on the subject glows as the camera moves",
    moods: ["warm", "natural", "cinematic", "premium"],
  },
  {
    id: "high-key",
    label: "Bright studio",
    image:
      "crisp high-key studio light: a large overhead softbox plus two strip lights, almost shadowless, clean specular highlights",
    video: "bright even high-key studio light with clean, steady highlights",
    moods: ["bright", "clean", "playful"],
  },
  {
    id: "spotlight",
    label: "Spotlight",
    image:
      "one focused spotlight from above in a dark surround, deep falloff, a bright pool of light under the subject",
    video:
      "a single spotlight from above; the surround stays dark while the subject glows in its pool",
    moods: ["dramatic", "luxury", "premium", "cinematic"],
  },
  {
    id: "backlit",
    label: "Backlit glow",
    image:
      "strong backlight through and around the subject, a glowing rim and a little soft haze in the air",
    video: "strong backlight with a glowing rim; a little haze drifts slowly through the beam",
    moods: ["dramatic", "cinematic", "warm"],
  },
  {
    id: "window-shadows",
    label: "Window shadows",
    image:
      "hard sunlight through a window casting crisp geometric frame shadows across the set and the subject",
    video: "hard sunlight through a window; the geometric shadows slide slowly across the set",
    moods: ["natural", "editorial", "warm", "calm"],
  },
  {
    id: "rim-kicker",
    label: "Sculpted rim",
    image:
      "a soft key from the front-left, two hard strip lights behind left and right carving bright rim lines down both edges, dark background",
    video:
      "a soft key with two hard rim strips; the rim lines catch and travel along the edges as the camera moves",
    moods: ["premium", "luxury", "dramatic"],
    suits: ["bottle", "can", "device", "jewellery", "cosmetic"],
  },
  {
    id: "low-key-noir",
    label: "Low-key noir",
    image:
      "low-key light: one narrow hard source from the side, most of the frame in rich shadow, only the subject's key planes lit",
    video: "low-key light from one side; shadows stay deep and the subject's edges catch the light",
    moods: ["dramatic", "luxury", "cinematic"],
  },
  {
    id: "gel-accent",
    label: "Colour gel",
    image:
      "a neutral key plus one coloured gel light from behind in the brand's accent colour, washing the backdrop and leaving a coloured edge on the subject",
    video: "a neutral key with one brand-colour gel behind; the coloured wash pulses gently once",
    moods: ["bold", "playful", "cinematic"],
  },
  {
    id: "caustics",
    label: "Water caustics",
    image:
      "light through rippled water or glass projecting moving caustic patterns across the set and subject, bright and fresh",
    video: "rippling water caustics dancing slowly across the set and the subject",
    moods: ["bright", "natural", "premium"],
    suits: ["bottle", "cosmetic", "drink", "jar", "can"],
  },
  {
    id: "overcast-soft",
    label: "Overcast",
    image: "soft overcast outdoor light, no hard shadows, true colours, calm and matte",
    video: "soft overcast outdoor light that never changes, true colours",
    moods: ["natural", "calm", "editorial"],
  },
  {
    id: "practical-night",
    label: "Night practicals",
    image:
      "night scene lit by practical sources in frame (a lamp, a neon sign out of focus, city lights), warm pools against cool shadow",
    video:
      "night lit by practical lamps and soft out-of-focus city lights, warm pools against cool shadow",
    moods: ["cinematic", "dramatic", "bold"],
  },
];

/* ───────────── camera (lens, angle, depth) ───────────── */

export const CAMERAS: readonly Recipe[] = [
  {
    id: "three-quarter-50",
    label: "Three-quarter",
    image:
      "a three-quarter view at the subject's height, 50mm lens at f/8, everything sharp, true proportions",
    moods: ["clean", "premium", "bright"],
    physical: true,
  },
  {
    id: "hero-low-35",
    label: "Low hero angle",
    image:
      "a low hero angle looking slightly up at the subject, 35mm lens, the subject towering and monumental, f/5.6",
    moods: ["bold", "dramatic", "cinematic", "premium"],
  },
  {
    id: "macro-100",
    label: "Macro detail",
    image:
      "a 100mm macro close-up on one telling detail (texture, edge, a drop, a stitch), razor-thin focus, the rest melting into soft blur",
    moods: ["premium", "luxury", "editorial"],
    physical: true,
  },
  {
    id: "eye-85",
    label: "Portrait lens",
    image:
      "eye level with an 85mm lens at f/2, the subject crisp against a softly blurred background, natural perspective",
    moods: ["editorial", "natural", "calm", "warm"],
  },
  {
    id: "top-down-50",
    label: "Top-down",
    image:
      "straight top-down overhead view, 50mm lens, a flat graphic arrangement with even spacing and clean negative space",
    moods: ["clean", "playful", "editorial"],
  },
  {
    id: "straight-on-90",
    label: "Straight-on catalogue",
    image:
      "dead straight-on front view, 90mm lens at f/11 for minimal distortion, the product upright, centred and fully sharp",
    moods: ["clean", "bright"],
    physical: true,
  },
  {
    id: "wide-24",
    label: "Wide environment",
    image:
      "a wide 24mm view showing the subject in its world, the subject a clear focal point in the lower third, deep focus",
    moods: ["cinematic", "natural", "editorial"],
  },
  {
    id: "tele-135",
    label: "Long lens",
    image:
      "a long 135mm lens from a distance, compressed perspective, the background a smooth wash of colour behind the subject",
    moods: ["premium", "cinematic", "calm"],
  },
  {
    id: "phone-26",
    label: "Phone camera",
    image:
      "shot like a modern phone camera at arm's length, 26mm equivalent, natural light, honest and unpolished but sharp",
    moods: ["natural", "playful"],
  },
];

/* ───────────── sets and surfaces (at most two props) ───────────── */

export const SETS: readonly Recipe[] = [
  {
    id: "seamless-paper",
    label: "Seamless colour",
    image:
      "a seamless paper sweep in a light tint of the brand colour, a soft floor shadow, nothing else in frame",
    moods: ["clean", "bright", "premium"],
  },
  {
    id: "colour-block",
    label: "Colour blocks",
    image:
      "a set of two or three flat colour-block planes and a step in the brand palette, crisp edges, graphic and modern",
    moods: ["bold", "playful", "clean"],
  },
  {
    id: "sculpted-plinth",
    label: "Sculpted plinth",
    image:
      "the subject on a sculpted plinth (a cylinder or stepped block) in matte plaster, a soft gradient backdrop behind",
    moods: ["premium", "luxury", "calm"],
    physical: true,
  },
  {
    id: "stone-slab",
    label: "Stone slab",
    image:
      "a honed travertine or marble slab with natural veining, one small natural prop at the edge of frame",
    moods: ["luxury", "premium", "natural"],
    physical: true,
  },
  {
    id: "mirror-acrylic",
    label: "Mirror floor",
    image:
      "a glossy black or mirror-acrylic floor with a clean reflection of the subject, a dark graduated backdrop",
    moods: ["luxury", "dramatic", "premium"],
    physical: true,
  },
  {
    id: "water-surface",
    label: "Water",
    image:
      "the subject resting at or rising from a calm water surface, a few crisp droplets and ripples, fresh and clean",
    moods: ["bright", "natural", "premium"],
    suits: ["bottle", "cosmetic", "drink", "can", "jar"],
    physical: true,
  },
  {
    id: "sand-dune",
    label: "Sand and sun",
    image:
      "soft sculpted sand with wind ripples, warm sun shadows, a minimal sun-baked world around the subject",
    moods: ["warm", "natural", "calm"],
    physical: true,
  },
  {
    id: "linen-fold",
    label: "Linen",
    image:
      "softly folded natural linen in an off-white or brand tint, gentle creases catching the light",
    moods: ["calm", "natural", "editorial"],
  },
  {
    id: "wood-grain",
    label: "Warm wood",
    image: "a warm oiled wood surface with visible grain, one simple ceramic or paper prop",
    moods: ["warm", "natural"],
  },
  {
    id: "concrete",
    label: "Raw concrete",
    image:
      "raw smooth concrete surfaces and a plain wall, cool and architectural, the subject the only colour",
    moods: ["bold", "editorial", "dramatic"],
  },
  {
    id: "velvet-drape",
    label: "Velvet drape",
    image:
      "a deep velvet drape in a rich tone of the brand palette, soft folds catching light, intimate and opulent",
    moods: ["luxury", "dramatic"],
    physical: true,
  },
  {
    id: "botanical",
    label: "Botanical shade",
    image:
      "dappled shade from leaves falling across a pale set, one stem in soft focus at the edge",
    moods: ["natural", "calm", "warm"],
  },
  {
    id: "home-counter",
    label: "Real home",
    image:
      "a real, tidy home surface (a kitchen counter or bathroom shelf) in soft focus behind, lived-in but uncluttered",
    moods: ["natural", "warm", "editorial"],
  },
  {
    id: "workspace",
    label: "Workspace",
    image: "a clean modern desk or workspace, a laptop or notebook in soft focus, calm and focused",
    moods: ["clean", "calm", "editorial"],
    suits: ["software", "service", "device"],
  },
  {
    id: "city-night",
    label: "City at night",
    image:
      "a city street or rooftop at night, wet ground with soft reflections, bokeh lights far behind",
    moods: ["cinematic", "bold", "dramatic"],
  },
];

/* ───────────── colour grades (within the brand palette) ───────────── */

export const GRADES: readonly Recipe[] = [
  {
    id: "clean-neutral",
    label: "Clean neutral",
    image: "a clean neutral grade with true whites and accurate product colour",
    moods: ["clean", "bright"],
  },
  {
    id: "warm-film",
    label: "Warm film",
    image: "a warm film grade: soft highlights, gentle grain, honey midtones",
    moods: ["warm", "natural", "editorial", "cinematic"],
  },
  {
    id: "cool-crisp",
    label: "Cool and crisp",
    image:
      "a cool crisp grade: clean blue-leaning shadows, bright neutral highlights, high clarity",
    moods: ["clean", "bold", "premium"],
  },
  {
    id: "rich-deep",
    label: "Rich and deep",
    image: "a rich deep grade: dense blacks, saturated jewel midtones, glowing highlights",
    moods: ["luxury", "dramatic", "premium"],
  },
  {
    id: "pastel-soft",
    label: "Soft pastel",
    image: "a soft pastel grade: lifted shadows, airy low-contrast tones",
    moods: ["calm", "playful", "bright"],
  },
  {
    id: "muted-matte",
    label: "Muted matte",
    image: "a muted matte grade: desaturated earth tones, soft contrast, an editorial print look",
    moods: ["editorial", "calm", "natural"],
  },
  {
    id: "vivid-pop",
    label: "Vivid pop",
    image: "a vivid pop grade: saturated brand colours, punchy contrast, clean shadows",
    moods: ["bold", "playful", "bright"],
  },
  {
    id: "teal-amber",
    label: "Cinema",
    image:
      "a cinema grade: warm amber skin and highlights against cool teal shadows, gentle contrast",
    moods: ["cinematic", "dramatic"],
  },
];

/* ───────────── video moves (one per shot) ───────────── */

export const MOVES: readonly Recipe[] = [
  {
    id: "push-in",
    label: "Slow push-in",
    image: "",
    video: "a slow, steady push-in toward the subject, ending a little closer",
    moods: ["premium", "cinematic", "calm"],
  },
  {
    id: "pull-back-reveal",
    label: "Pull-back reveal",
    image: "",
    video: "starts tight on a detail and pulls slowly back to reveal the whole subject",
    moods: ["dramatic", "cinematic", "premium"],
  },
  {
    id: "orbit",
    label: "Orbit",
    image: "",
    video: "a slow half orbit around the subject at its height, the subject staying centred",
    moods: ["luxury", "premium", "cinematic"],
    physical: true,
  },
  {
    id: "macro-glide",
    label: "Macro glide",
    image: "",
    video: "a macro lens gliding slowly sideways across a detail, shallow focus",
    moods: ["luxury", "premium", "editorial"],
    physical: true,
  },
  {
    id: "top-down-drift",
    label: "Overhead drift",
    image: "",
    video: "a top-down view drifting slowly across the arrangement",
    moods: ["clean", "playful", "editorial"],
  },
  {
    id: "parallax-slide",
    label: "Parallax slide",
    image: "",
    video: "a slow sideways slide with foreground elements passing in front for depth",
    moods: ["cinematic", "natural", "editorial"],
  },
  {
    id: "turntable",
    label: "Turntable",
    image: "",
    video:
      "a locked-off camera while the product turns slowly on a turntable, a full clean rotation",
    moods: ["clean", "bright"],
    physical: true,
  },
  {
    id: "rack-focus",
    label: "Focus pull",
    image: "",
    video: "a locked-off frame where focus pulls from the foreground to the subject",
    moods: ["cinematic", "editorial", "premium"],
  },
  {
    id: "crane-down",
    label: "Crane down",
    image: "",
    video: "a slow crane down from above to the subject's height",
    moods: ["cinematic", "dramatic"],
  },
  {
    id: "handheld-follow",
    label: "Handheld",
    image: "",
    video: "a gentle handheld follow, natural small sway, never shaky",
    moods: ["natural", "playful"],
  },
  {
    id: "light-sweep",
    label: "Light sweep",
    image: "",
    video: "a still camera while a band of light sweeps slowly across the subject",
    moods: ["luxury", "premium", "dramatic"],
    physical: true,
  },
  {
    id: "locked-off",
    label: "Still frame",
    image: "",
    video: "a locked-off still camera; only the subject and the light move",
    moods: ["calm", "clean"],
  },
];

export type RecipeAxis = "light" | "camera" | "set" | "grade" | "move";

export const RECIPES: Record<RecipeAxis, readonly Recipe[]> = {
  light: LIGHTING,
  camera: CAMERAS,
  set: SETS,
  grade: GRADES,
  move: MOVES,
};

export function recipeById(axis: RecipeAxis, id: unknown): Recipe | null {
  return typeof id === "string" ? (RECIPES[axis].find((r) => r.id === id) ?? null) : null;
}

/** Whether a recipe can be used for this product (physical, suits, avoid). */
export function recipeFits(
  recipe: Recipe,
  product: { type: ProductType; physical: boolean } | null,
): boolean {
  const physical = product?.physical ?? false;
  if (recipe.physical && !physical) return false;
  if (product && recipe.avoid?.includes(product.type)) return false;
  if (!recipe.suits?.length) return true;
  // A recipe for particular things: only those (no product: only services and software).
  return product
    ? recipe.suits.includes(product.type)
    : recipe.suits.some((t) => t === "software" || t === "service");
}
