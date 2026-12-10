// The public website (mellox.ai) has exactly one copy: src/marketing + src/app/(marketing), built by the same
// Dockerfile as the app. A second copy in its own folder is never deployed, so changes made there never reach the
// live site (December 2026: a redesign sat in mellox/ for weeks while Railway kept serving the old pages).
import fs from "node:fs";
import path from "node:path";
import postcss from "postcss";
import { describe, expect, it } from "vitest";
// @ts-expect-error plain ESM script without types
import { WRAPPER, isExempt } from "../../scripts/scope-marketing-css.mjs";

const ROOT = path.resolve(__dirname, "../..");

function files(dir: string, ext: RegExp): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === "node_modules" ? [] : files(p, ext);
    return ext.test(e.name) ? [p] : [];
  });
}

describe("public website", () => {
  it("has no second website app beside the one Railway builds", () => {
    const others = fs
      .readdirSync(ROOT, { withFileTypes: true })
      .filter((e) => e.isDirectory() && !e.name.startsWith(".") && e.name !== "node_modules")
      .filter((e) => {
        const pkg = path.join(ROOT, e.name, "package.json");
        return fs.existsSync(pkg) && /"next"\s*:/.test(fs.readFileSync(pkg, "utf8"));
      })
      .map((e) => e.name);
    // Bring design updates into src/marketing (see CLAUDE.md, "Public website") instead of a separate Next.js app.
    expect(others).toEqual([]);
  });

  it("keeps every website stylesheet inside the site wrapper", () => {
    const leaks: string[] = [];
    for (const f of files(path.join(ROOT, "src/marketing/components"), /\.css$/)) {
      postcss.parse(fs.readFileSync(f, "utf8")).walkRules((rule) => {
        if (isExempt(rule)) return;
        for (const s of rule.selectors) {
          const ok = s.startsWith(WRAPPER) || /^(?:html|:root)[.[:]/.test(s); // classes the site sets on <html>
          if (!ok) leaks.push(`${path.relative(ROOT, f)}: ${s}`);
        }
      });
    }
    // Fix with: node scripts/scope-marketing-css.mjs <file>
    expect(leaks).toEqual([]);
  });

  it("imports website code only from the website's own folders", () => {
    const bad: string[] = [];
    const dirs = ["src/marketing/components", "src/app/(marketing)"];
    for (const dir of dirs) {
      for (const f of files(path.join(ROOT, dir), /\.tsx?$/)) {
        const src = fs.readFileSync(f, "utf8");
        for (const m of src.matchAll(/from\s+["'](@\/(?:components|lib)\/[^"']+)["']/g)) {
          // the app's own modules a website page may use on purpose
          if (/^@\/lib\/engage\/|^@\/lib\/utils$/.test(m[1])) continue;
          bad.push(`${path.relative(ROOT, f)}: ${m[1]}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });
});
