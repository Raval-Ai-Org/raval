// The onboarding films (scripts/onboarding-films.py writes the files): small
// living scenes behind Mox's own screens, and the teleport into the app.
// Browser-safe and pure.

export const STORY_SCENES = ["writing", "looking", "planning", "relaxing"] as const;
/** Mox doing something small in a real landscape, words in the sky above. */
export type StoryScene = (typeof STORY_SCENES)[number];
export type OnboardingFilm = StoryScene | "day" | "finish" | "teleport";

/** Films with a second crop for tall screens (`-m`). */
const TALL: ReadonlySet<OnboardingFilm> = new Set([...STORY_SCENES, "finish", "teleport"]);

export function isStoryScene(scene: string): scene is StoryScene {
  return (STORY_SCENES as readonly string[]).includes(scene);
}

/**
 * The film and its first frame; `tall` picks the phone crop where there is one,
 * `wide` the story scenes' wider one (more landscape, Mox the same size).
 */
export function onboardingFilm(name: OnboardingFilm, tall = false, wide = false) {
  const crop = tall && TALL.has(name) ? "-m" : wide && isStoryScene(name) ? "-w" : "";
  const base = `/brand/mox/onboarding/film/${name}${crop}`;
  // `/brand` is cached for a day, so a remade film needs a new address.
  const version = name === "day" ? "?v=2" : "";
  return { src: `${base}.mp4${version}`, poster: `${base}.webp${version}` };
}
