// The website text a Brand DNA scan reads. Menus, cookie notes and footers
// repeat on every page: each line is kept once, and the room that frees goes to
// the pages that would otherwise be cut off at the end. Pure.

export type PageText = { label: string; html: string };

const BLOCK_END =
  /<\/(?:p|div|li|h[1-6]|section|article|header|footer|nav|tr|td|th|dt|dd|button|a|figcaption|blockquote)>|<br\s*\/?>/gi;

/** What a page sells for and what buyers say come first when room is short. */
const TELLING = /pric|plan|cost|product|service|shop|menu|review|testimonial|case-stud|about/i;

/**
 * Every page's own text under its label, within `max` characters. A page that
 * needs less than its share leaves the rest to the others.
 */
export function pagesText(
  pages: readonly PageText[],
  strip: (html: string, max?: number) => string,
  max: number,
): string {
  const seen = new Set<string>();
  const read = pages
    .map((page) => {
      const lines: string[] = [];
      // Scripts and styles go with their contents before the page is cut into lines.
      const visible = page.html.replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, " ");
      for (const block of visible.replace(BLOCK_END, "$&\n").split("\n")) {
        const line = strip(block, 4000).trim();
        if (!line) continue;
        const key = line.toLowerCase().replace(/\s+/g, " ");
        if (seen.has(key)) continue;
        seen.add(key);
        lines.push(line);
      }
      return { label: page.label, text: lines.join("\n") };
    })
    .filter((page) => page.text);
  const overhead = read.reduce((sum, page) => sum + page.label.length + 10, 0);
  let room = Math.max(0, max - overhead);
  const share = new Map<string, number>();
  // Smallest first: whatever a short page doesn't use is shared by the rest.
  const byNeed = [...read].sort((a, b) => a.text.length - b.text.length);
  const weight = (label: string) => (TELLING.test(label) ? 1.5 : 1);
  let left = byNeed.reduce((sum, page) => sum + weight(page.label), 0);
  for (const page of byNeed) {
    const w = weight(page.label);
    const take = Math.min(page.text.length, Math.floor((room * w) / left));
    share.set(page.label, take);
    room -= take;
    left -= w;
  }
  return read
    .map((page) => `${page.label}\n${page.text.slice(0, share.get(page.label))}`)
    .join("\n\n---\n\n");
}
