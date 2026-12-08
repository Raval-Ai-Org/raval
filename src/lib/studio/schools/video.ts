// Video schools (Round 11): short-video pacing per market group (hook, pace,
// captions), with a country note where one differs. Words stay in the
// brand's content language; these notes never choose it. Pure and
// browser-safe.

import type { School } from "./design";

/** Keyed by MARKET_GROUPS ids (markets.ts). */
export const VIDEO_SCHOOLS: Readonly<Record<string, School>> = {
  "north-america": {
    group:
      "Hook with the payoff or problem in second one; brisk cuts, creator-style talk; short bold captions.",
  },
  "uk-ireland": {
    group:
      "Hook with a relatable moment or dry line; natural pace, let the joke land; clean captions, no shouting.",
  },
  "western-europe": {
    group:
      "Hook with a striking image or concrete point; measured, clean cuts; small tidy captions with room to read.",
    countries: {
      FR: "Hook with a striking image or witty line; stylish rhythm, let mood and music work; discreet, elegant captions.",
      DE: "Hook with the concrete problem or result; show how it works, steady pace; clear, accurate captions.",
      ES: "Hook with a lively everyday moment; quick, chatty, humorous; bold readable captions.",
      IT: "Hook with a sensory close-up or gesture of craft; fluid pace, music-led; spare, elegant captions.",
    },
  },
  nordics: {
    group:
      "Hook with a real moment or honest line; unhurried, natural sound, few effects; small clean captions.",
  },
  "eastern-europe": {
    group:
      "Hook with the problem or result; brisk, practical, a wry beat welcome; clear captions with correct accents.",
  },
  turkiye: {
    group:
      "Hook with an emotional or funny moment; lively pace, strong music, story payoff; big captions.",
  },
  gulf: {
    group:
      "Hook with a polished striking shot or direct greeting; smooth confident pace; uncrowded captions, Arabic set right to left.",
    countries: {
      SA: "Hook with a familiar local moment or direct line in a Saudi voice; confident, quick; large captions, Arabic right to left.",
      KW: "Hook with a witty line or relatable skit; quick, talk-led; large captions, Arabic right to left.",
    },
  },
  "levant-north-africa": {
    group:
      "Hook with a relatable situation; talk-led, warm, humour welcome; large captions in the spoken dialect.",
    countries: {
      EG: "Hook with a funny everyday situation or punchline setup; quick, talky, expressive; big colloquial captions.",
    },
  },
  "sub-saharan-africa": {
    group:
      "Hook with energy, humour or a clear result; rhythm-led cuts to music; big captions that read on small phones.",
  },
  "south-asia": {
    group:
      "Hook with a face, question or result at once; quick, music-led, story or demo; big captions, price clear.",
  },
  "southeast-asia": {
    group:
      "Hook fast with a reaction, problem or deal; quick playful cuts, trending sound feel; big colourful captions.",
    countries: {
      SG: "Hook with the useful point or price at once; quick, tidy, to the point; clear captions.",
      TH: "Hook with a comic or surprising skit; playful timing, a twist payoff; large expressive captions.",
    },
  },
  "east-asia": {
    group:
      "Hook with the result or a bold on-screen title; tight, information-rich cuts; captions on nearly every line.",
    countries: {
      JP: "Hook with a clear on-screen question or title; step-by-step, neat; frequent labelled captions that explain each shot.",
      KR: "Hook with the result or before-moment at once; fast, crisp cuts; punchy centred captions.",
      TW: "Hook with a relatable question or reaction; friendly, brisk; captions on nearly every line.",
    },
  },
  oceania: {
    group:
      "Hook with a candid moment or deadpan line; relaxed but tight, real outdoor sound; simple captions.",
  },
  "latin-america": {
    group:
      "Hook with a face, joke or surprise at once; fast, music-driven, expressive; big lively captions.",
    countries: {
      CL: "Hook with a relatable moment or dry line; brisk, practical, humour welcome; clear captions.",
    },
  },
};
