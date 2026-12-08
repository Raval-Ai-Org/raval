// Native copy banks (Round 11): what a native writer knows about one language.
// Pure and browser-safe. A field is left out when we are not sure of it.

/** A phrase to catch (plain text or a pattern) and what to say instead. */
export type Fix = readonly [find: string | RegExp, say: string];

/**
 * How a plain phrase is matched. "word": not inside a longer word. "start":
 * may carry suffixes (Turkish). "arabic" / "hebrew": may carry an attached
 * one-letter "and" prefix. "anywhere": scripts written without spaces, or
 * with particles glued on.
 */
export type Matching = "word" | "start" | "arabic" | "hebrew" | "anywhere";

export type CopyBank = {
  /** The one guidance line a writer reads (220 characters at most). */
  line: string;
  formality?: string;
  buttons?: readonly string[];
  offers?: string;
  numbers?: string;
  /** Common misspellings: [wrong, right]. */
  spelling?: readonly Fix[];
  /** Wording that reads as machine translation: [phrase, say instead]. */
  calques?: readonly Fix[];
  matching?: Matching;
  /**
   * Whole-text checks (script, punctuation). Skipped for bilingual labels,
   * where part of the text is rightly in the other language.
   */
  textCheck?: (text: string) => string[];
};
