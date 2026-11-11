// Versions of the creative library and of each prompt builder (ADR-0047).
// Stored with every post (`meta.creative_library`) and asset
// (`metadata.prompt_versions`), so a change in output can be traced to the
// prompt that made it. Bump the one you change; never reuse a value.

/** The categories and recipes in creative/ (categories.ts, recipes.ts). */
export const LIBRARY_VERSION = "creative-2026-11.1";

export const PROMPT_VERSIONS = {
  /** Social and image-first pictures (post-image.ts + runner imagePrompt). */
  image: "image-3",
  /** Designed ad pictures (visual-prompts.server.ts adImagePrompt). */
  ad: "ad-2",
  /** Product hero posters (product-hero/prompt.ts). */
  hero: "hero-2",
  /** The video storyboard writer (prompts.ts buildVideoStoryboardPrompt). */
  storyboard: "storyboard-2",
  /** One video clip (video/storyboard.ts clipPrompt + video/adapters.ts). */
  clip: "clip-2",
} as const;
