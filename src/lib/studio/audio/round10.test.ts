import { describe, expect, it } from "vitest";
import {
  pickVoice,
  voiceLanguageInput,
  voiceoverText,
  voiceRequestFor,
  VOICES,
} from "./soundtrack";

describe("voiceover in the brand's language", () => {
  it("keeps English on the default path", () => {
    expect(voiceRequestFor(undefined)).toEqual({ voice: "default", code: "en" });
    expect(voiceRequestFor("English")).toEqual({ voice: "default", code: "en" });
  });

  it("sends other languages to the multilingual model", () => {
    expect(voiceRequestFor("Arabic")).toEqual({ voice: "multilingual", code: "ar" });
    expect(voiceRequestFor("Spanish")).toEqual({ voice: "multilingual", code: "es" });
    expect(voiceRequestFor("Vietnamese")).toEqual({ voice: "default", code: "vi" });
  });

  it("gives no voice where none speaks it well", () => {
    expect(voiceRequestFor("Urdu")).toBeNull();
    expect(voiceRequestFor("Hebrew")).toBeNull();
  });

  it("names the language only to models that accept it", () => {
    expect(voiceLanguageInput("elevenlabs/text-to-speech-turbo-2-5", "ar")).toEqual({
      language_code: "ar",
    });
    expect(voiceLanguageInput("elevenlabs/text-to-speech-multilingual-v2", "ar")).toEqual({});
    expect(voiceLanguageInput("elevenlabs/text-to-speech-turbo-2-5", "en")).toEqual({});
  });

  it("an English brand keeps the same voice", () => {
    const a = pickVoice({ seed: "ws-1", brandVoice: "warm and friendly" });
    expect(VOICES).toContain(a);
    expect(pickVoice({ seed: "ws-1", brandVoice: "warm and friendly" })).toBe(a);
  });

  it("counts Chinese words by characters", () => {
    const line = "这".repeat(40);
    // 8 s holds about 18 words: 40 characters (20 word units) do not fit.
    expect(voiceoverText([line], 8)).toBeNull();
    expect(voiceoverText(["这是一个很好的产品"], 8)).not.toBeNull();
  });
});
