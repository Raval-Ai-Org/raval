// Fits a video prompt into a model's character limit without cutting the
// rules at its end. Whole sections go first, least important first; only if
// that is not enough is the end cut, and never a timed beat or a spoken line
// while anything else is left. Pure; used by the KIE request builder.

/** Sections a prompt can lose first, in order. The beat sheet, dialogue, product facts and "do not include" stay. */
const DROPPABLE = ["CREATIVE NOTES", "BRAND VOICE", "CAMERA & LOOK"];

const HEADING = /^([A-Z][A-Z &()/-]{3,})(?=:|\s*\(|\s*$)/;

/** A timed beat ("[0–4s] …", "0-4s: …"), a line somebody speaks, or what the last try got wrong. */
const KEEP = /^\[?[\d.]+\s*[–-]\s*[\d.]+\s?s\b|\bsays:? "|\bVoiceover: "|^FIX FROM THE LAST TRY:/;

/** A section runs from its heading to the next heading or blank line. */
function sections(prompt: string): { name: string | null; text: string }[] {
  const out: { name: string | null; text: string }[] = [];
  for (const line of prompt.split("\n")) {
    const heading = line.match(HEADING)?.[1]?.trim() ?? null;
    if (heading || !out.length || !line.trim()) out.push({ name: heading, text: line });
    else out[out.length - 1].text += `\n${line}`;
  }
  return out;
}

export function fitVideoPrompt(prompt: string, limit: number): string {
  if (prompt.length <= limit) return prompt;
  let parts = sections(prompt);
  for (const name of DROPPABLE) {
    parts = parts.filter((part) => part.name !== name);
    const joined = parts.map((part) => part.text).join("\n");
    if (joined.length <= limit) return joined;
  }
  const lines = parts.flatMap((part) => part.text.split("\n"));
  let over = lines.join("\n").length - limit;
  for (let i = lines.length - 1; i > 0 && over > 0; i--) {
    if (KEEP.test(lines[i])) continue;
    if (lines[i].length > over) {
      lines[i] = lines[i].slice(0, -over);
      over = 0;
    } else {
      over -= lines[i].length + 1;
      lines.splice(i, 1);
    }
  }
  return lines.join("\n").slice(0, limit);
}
