// Small helpers shared by the storytelling pickers. Pure and browser-safe.

/** Longest guidance line any picker here returns. */
export const LINE_LIMIT = 300;

export function hash(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** The brief already lays out its own slides or frames: numbered, or a list. */
export function briefLaysOutParts(brief: string): boolean {
  if (/\b(?:slide|frame)\s*#?\s*[1-9]\b/i.test(brief)) return true;
  const listed = brief.match(/^[ \t]*(?:\p{Nd}{1,2}[.)]|[-*•▪‣])[ \t]+\S/gmu);
  return (listed?.length ?? 0) >= 3;
}

export function cut(line: string): string {
  return line.length > LINE_LIMIT ? `${line.slice(0, LINE_LIMIT - 1).trimEnd()}…` : line;
}
