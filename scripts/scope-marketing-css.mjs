// Limits website stylesheets to the website wrapper (.marketing-v2, set in src/app/(marketing)/layout.tsx), so the
// public site's CSS never leaks into the app (Next keeps a page's CSS loaded after client navigation).
//
// Use it whenever website styles come in from a design copy:
//   node scripts/scope-marketing-css.mjs src/marketing/components/some.css [more.css ...]
// With no arguments it scopes every .css file under src/marketing/components. It is idempotent: a selector that
// already starts with .marketing-v2 is left alone. tests/unit/marketing-site.test.ts fails on an unscoped selector.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import postcss from "postcss";

export const WRAPPER = ".marketing-v2";
// html/:root qualifiers that the site's scripts set on the wrapper instead of <html>
const WRAPPER_QUALIFIERS =
  /^(?:\[data-(?:night|dawn|lite|theme)[^\]]*\]|:not\(\[data-(?:night|dawn|lite|theme)[^)]*\]\)|:root)*$/;

export function scopeSelector(selector) {
  const s = selector.trim();
  if (!s || s.startsWith(WRAPPER)) return s;
  const m = s.match(/^(html|:root|body)((?:\[[^\]]*\]|:not\([^)]*\)|\.[\w-]+|:root)*)(.*)$/s);
  if (m) {
    const [, head, qual] = m;
    let rest = m[3];
    if (/^\s+body\b/.test(rest)) rest = rest.replace(/^\s+body/, "");
    if (head === "body" || WRAPPER_QUALIFIERS.test(qual))
      return WRAPPER + qual.replace(/:root/g, WRAPPER) + rest;
    return s; // html.mx-lock, html[data-preloaded]: set on <html> by the site's own scripts
  }
  return `${WRAPPER} ${s}`;
}

/** True when a rule's selectors don't need scoping (keyframe steps, nested rules). */
export function isExempt(rule) {
  for (let p = rule.parent; p; p = p.parent) {
    if (p.type === "atrule" && /keyframes$/i.test(p.name)) return true;
    if (p.type === "rule") return true;
  }
  return false;
}

export function scopeCss(css) {
  const root = postcss.parse(css);
  root.walkRules((rule) => {
    if (!isExempt(rule)) rule.selectors = rule.selectors.map(scopeSelector);
  });
  return root.toString();
}

function listCss(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? listCss(p) : e.name.endsWith(".css") ? [p] : [];
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const files =
    process.argv.length > 2 ? process.argv.slice(2) : listCss("src/marketing/components");
  for (const f of files) fs.writeFileSync(f, scopeCss(fs.readFileSync(f, "utf8")));
  console.log(`scoped ${files.length} stylesheet(s)`);
}
