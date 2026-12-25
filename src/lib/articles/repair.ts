// repair.ts — free fixes, in code, for the things the publish gate (render.ts)
// would refuse in a generated article: a second H1, skipped heading levels and
// an over-long title. Pure; running it twice changes nothing.

import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";

export const TITLE_MAX = 110;

/** The title cut at a word to the gate's limit; a shorter one is left as it is. */
export function fitTitle(title: string): string {
  if (title.length <= TITLE_MAX) return title;
  const head = title.slice(0, TITLE_MAX + 1);
  const space = head.lastIndexOf(" ");
  // No usable space (Chinese, Japanese…): cut at the limit, never inside a character.
  const cut =
    space >= 20 ? head.slice(0, space) : head.slice(0, TITLE_MAX).replace(/[\uD800-\uDBFF]$/, "");
  return cut.replace(/[\s:;,|([\-–—]+$/, "");
}

type Node = {
  type: string;
  depth?: number;
  children?: Node[];
  position?: { start: { offset?: number }; end: { offset?: number } };
};

/**
 * The page's H1 is the title, so a body H1 becomes H2 and no level is skipped.
 * Only heading markers change: code blocks and all other text stay as written.
 */
export function fitHeadings(markdown: string): string {
  const body = markdown.replace(/^#\s+.+\n+/, "");
  const headings: Node[] = [];
  const walk = (node: Node) => {
    if (node.type === "heading") headings.push(node);
    node.children?.forEach(walk);
  };
  walk(unified().use(remarkParse).use(remarkGfm).parse(body) as unknown as Node);

  const open: number[] = []; // the written levels of the sections we are inside
  const edits: { start: number; end: number; text: string }[] = [];
  for (const h of headings) {
    const written = Math.max(2, h.depth ?? 2);
    while (open.length && open[open.length - 1] >= written) open.pop();
    open.push(written);
    const depth = Math.min(6, open.length + 1);
    const start = h.position?.start.offset;
    const end = h.position?.end.offset;
    if (depth === h.depth || start === undefined || end === undefined) continue;
    const source = body.slice(start, end);
    const marks = "#".repeat(depth);
    const text = source.startsWith("#")
      ? source.replace(/^#+/, marks)
      : // An underlined (setext) heading: join its lines and drop the underline.
        `${marks} ${source
          .split("\n")
          .slice(0, -1)
          .map((line) => line.replace(/^[\s>]+/, "").trim())
          .join(" ")}`;
    edits.push({ start, end, text });
  }
  return edits.reduceRight((out, e) => out.slice(0, e.start) + e.text + out.slice(e.end), body);
}

export function repairArticle<T extends { title: string; markdown: string }>(article: T): T {
  return { ...article, title: fitTitle(article.title), markdown: fitHeadings(article.markdown) };
}
