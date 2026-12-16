// Saves the Vercel AI Gateway key from the clipboard into .env, then checks it.
// The key is never printed. Run: node scripts/set-vercel-key.mjs
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const NAME = "AI_GATEWAY_API_KEY";
const BASE = "https://ai-gateway.vercel.sh/v1";
const ENV = new URL("../.env", import.meta.url);

const key = execFileSync("powershell", ["-NoProfile", "-Command", "Get-Clipboard -Raw"], {
  encoding: "utf8",
}).trim();
if (!/^[A-Za-z0-9._-]{20,200}$/.test(key)) {
  console.error("The clipboard doesn't hold an API key. Copy the key in Vercel, then run again.");
  process.exit(1);
}

let env = readFileSync(ENV, "utf8");
const line = `${NAME}=${key}`;
const existing = new RegExp(`^${NAME}=.*$`, "m");
env = existing.test(env)
  ? env.replace(existing, () => line)
  : `${env.replace(/\s*$/, "")}\n${line}\n`;
writeFileSync(ENV, env);
console.log(`Saved ${NAME} to .env`);

const headers = { Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
async function check(label, path, init) {
  const res = await fetch(`${BASE}${path}`, { headers, ...init });
  const text = (await res.text()).replaceAll(key, "***");
  console.log(`${label}: ${res.ok ? "OK" : `FAILED (${res.status})`} ${text.slice(0, 300)}`);
}

await check("Key and balance", "/credits");
await check("Test reply (Claude Haiku)", "/chat/completions", {
  method: "POST",
  body: JSON.stringify({
    model: "anthropic/claude-haiku-5.5",
    max_tokens: 64,
    messages: [{ role: "user", content: "Reply with the word ready." }],
  }),
});
