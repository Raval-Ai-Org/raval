#!/usr/bin/env node
// Turns the free creative eval (ADR-0047) into a JSON + HTML comparison of the
// old path (Creative Director off) and the new one. It runs the eval test with
// CREATIVE_EVAL_OUT set, then writes evals/creative/out/report.{json,html}.
// Free: no model call, no render. The paid comparison is
// tests/live/creative-eval.live.ts behind CREATIVE_LIVE_AI=yes.
//
//   node scripts/creative-eval-report.mjs
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "evals", "creative", "out");
mkdirSync(outDir, { recursive: true });
const jsonPath = join(outDir, "report.json");

const run = spawnSync(
  process.execPath,
  [
    join(root, "node_modules", "vitest", "vitest.mjs"),
    "run",
    "src/lib/studio/creative/eval.test.ts",
  ],
  { cwd: root, stdio: "inherit", env: { ...process.env, CREATIVE_EVAL_OUT: jsonPath } },
);
if (run.status !== 0) {
  console.error("The eval failed; the report shows what it measured.");
}

const summary = JSON.parse(readFileSync(jsonPath, "utf8"));
const esc = (s) =>
  String(s).replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
const cell = (n, of) => `${n} / ${of}`;

const rows = summary.checks
  .map(
    (c) =>
      `<tr><td>${esc(c.id)}</td><td>${c.oldMeasured ? cell(c.old, c.oldMeasured) : "not measurable"}</td><td>${cell(c.next, c.of)}</td></tr>`,
  )
  .join("\n");
const cases = summary.results
  .map(
    (r) =>
      `<tr><td>${esc(r.id)}</td><td>${esc(r.surface)}</td><td>${esc(r.category)}</td><td>${r.checks
        .map((c) => `${c.next ? "pass" : "FAIL"} ${esc(c.id)}`)
        .join("<br>")}</td></tr>`,
  )
  .join("\n");

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Creative eval</title>
<style>
:root{--bg:#fff;--ink:#14161a;--muted:#5d6470;--line:#e3e6ea}
@media (prefers-color-scheme:dark){:root{--bg:#121417;--ink:#eef0f2;--muted:#9aa2ad;--line:#2a2f36}}
body{background:var(--bg);color:var(--ink);font:15px/1.5 system-ui,sans-serif;margin:0;padding:24px 16px;max-width:960px;margin-inline:auto}
table{border-collapse:collapse;width:100%;margin:12px 0 28px}td,th{border-bottom:1px solid var(--line);padding:8px;text-align:left;vertical-align:top}
p{color:var(--muted)}
</style></head><body>
<h1>Creative eval: free checks</h1>
<p>${summary.cases} synthetic cases. "Old" is the path with the Creative Director off. These checks measure what code decides (variety, fit, what survives a prompt cut), not how a picture looks.</p>
<table><thead><tr><th>Check</th><th>Old</th><th>New</th></tr></thead><tbody>${rows}</tbody></table>
<h2>Cases</h2>
<table><thead><tr><th>Case</th><th>Surface</th><th>Category</th><th>Checks</th></tr></thead><tbody>${cases}</tbody></table>
</body></html>`;
writeFileSync(join(outDir, "report.html"), html);
console.log(`Wrote ${jsonPath} and ${join(outDir, "report.html")}`);
