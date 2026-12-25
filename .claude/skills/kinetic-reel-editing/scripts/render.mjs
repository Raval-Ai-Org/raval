// node render.mjs <project> shots 0.4,2.1 | every 0.2 | video [--parts 2]
// Run from the repo root (Playwright comes from its node_modules).
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const [dir, mode = "video", arg] = process.argv.slice(2);
const P = path.resolve(dir);
const OUT = path.join(P, "out");
const cfg = JSON.parse(fs.readFileSync(path.join(P, "reel.json"), "utf8"));
const FPS = cfg.fps ?? 30;
const ffDir = process.env.FFMPEG_DIR ?? "H:/tools/ffmpeg/bin";
const ffmpeg = fs.existsSync(`${ffDir}/ffmpeg.exe`) ? `${ffDir}/ffmpeg.exe` : "ffmpeg";
const shell =
  process.env.CHROME_SHELL ??
  "H:/reanimate/skills/reanimate/scripts/.ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe";
const { chromium } = createRequire(path.join(process.cwd(), "package.json"))("playwright");
const TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ttf": "font/ttf",
};

async function open() {
  const root = path.join(P, "web");
  const server = http.createServer((q, r) => {
    const file = path.join(root, decodeURIComponent(q.url.split("?")[0]));
    fs.readFile(file, (err, body) => {
      if (err || !file.startsWith(root)) return r.writeHead(404).end();
      r.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "text/plain" });
      r.end(body);
    });
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const browser = await chromium.launch({
    executablePath: fs.existsSync(shell) ? shell : undefined,
    args: ["--force-color-profile=srgb", "--disable-lcd-text"],
  });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on("pageerror", (e) => console.log("page error:", e.message));
  page.on("requestfailed", (q) => console.log("missing:", q.url()));
  page.on("console", (m) => m.type() === "error" && console.log("console:", m.text()));
  await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
  await page.waitForFunction("window.READY || window.ERR", null, { timeout: 60000 });
  const error = await page.evaluate("window.ERR");
  const close = async () => {
    await browser.close();
    server.close();
  };
  if (error) {
    await close();
    throw new Error(error);
  }
  const D = await page.evaluate("window.D");
  const sfx = await page.evaluate("window.SFX");
  if (sfx) fs.writeFileSync(path.join(OUT, "sfx.json"), JSON.stringify(sfx));
  return { page, D, close };
}

const run = (cmd, args) =>
  new Promise((done, fail) => {
    const child = spawn(cmd, args, { stdio: "inherit" });
    child.on("close", (code) => (code ? fail(new Error(`${cmd} exited ${code}`)) : done()));
  });

// Frames [a, b): four samples over half a frame each, averaged (180 degree shutter).
async function segment(a, b, out) {
  const { page, close } = await open();
  const ff = spawn(
    ffmpeg,
    [
      ..."-v error -y -f image2pipe -c:v mjpeg".split(" "),
      "-framerate",
      String(FPS * 4),
      ..."-i - -vf".split(" "),
      `tmix=frames=4,select='eq(mod(n,4),3)',setpts=N/(${FPS}*TB),scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv444p`,
      "-r",
      String(FPS),
      ..."-c:v libx264 -preset veryfast -crf 6 -threads 1".split(" "),
      out,
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const started = Date.now();
  for (let f = a; f < b; f++) {
    for (let k = 0; k < 4; k++) {
      await page.evaluate((t) => window.seek(t), f / FPS + k / (FPS * 8));
      const shot = await page.screenshot({ type: "jpeg", quality: 96 });
      if (!ff.stdin.write(shot)) await new Promise((r) => ff.stdin.once("drain", r));
    }
    if ((f - a) % 60 === 59)
      console.log("frame", f, `${Math.round((Date.now() - started) / 1000)}s`);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on("close", r));
  await close();
}

async function stills(times) {
  const { page, D, close } = await open();
  const folder = path.join(OUT, "shots");
  fs.rmSync(folder, { recursive: true, force: true });
  fs.mkdirSync(folder, { recursive: true });
  const list =
    times ?? Array.from({ length: Math.ceil(D / Number(arg ?? 0.2)) }, (_, i) => i * (arg ?? 0.2));
  for (const t of list.filter((t) => t < D)) {
    await page.evaluate((t) => window.seek(t), t);
    const name = `${t.toFixed(3).padStart(7, "0")}.jpg`;
    await page.screenshot({ path: path.join(folder, name), type: "jpeg", quality: 90 });
  }
  console.log("shots in", folder);
  await close();
}

async function video() {
  const { D, close } = await open();
  await close();
  const total = Math.round(D * FPS);
  const at = process.argv.indexOf("--parts");
  const parts = at > 0 ? Number(process.argv[at + 1]) : 2;
  const files = [];
  const jobs = [];
  for (let i = 0; i < parts; i++) {
    const a = Math.round((total * i) / parts);
    const b = Math.round((total * (i + 1)) / parts);
    const file = path.join(OUT, `part${i}.mp4`);
    files.push(file);
    jobs.push(
      run(process.execPath, [fileURLToPath(import.meta.url), P, "segment", `${a},${b},${i}`]),
    );
  }
  await Promise.all(jobs);
  const list = path.join(OUT, "parts.txt");
  fs.writeFileSync(list, files.map((f) => `file '${f.replaceAll("\\", "/")}'`).join("\n"));
  const main = path.join(OUT, "reel.mp4");
  const audio = (n) => path.join(OUT, n);
  if (!fs.existsSync(audio("mix_voice.wav"))) throw new Error("run audio.py first");
  await run(ffmpeg, [
    ..."-v error -y -f concat -safe 0".split(" "),
    "-i",
    list,
    "-i",
    audio("mix_voice.wav"),
    "-vf",
    "noise=c0s=2:c0f=t,format=yuv420p",
    ..."-color_primaries bt709 -color_trc bt709 -colorspace bt709".split(" "),
    ..."-c:v libx264 -preset medium -crf 18 -maxrate 16M -bufsize 32M".split(" "),
    ..."-c:a aac -b:a 256k -movflags +faststart".split(" "),
    "-t",
    String(total / FPS),
    main,
  ]);
  await run(ffmpeg, [
    ..."-v error -y".split(" "),
    "-i",
    main,
    "-i",
    audio("mix_novoice.wav"),
    ..."-map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart".split(" "),
    "-t",
    String(total / FPS),
    path.join(OUT, "reel-no-voice.mp4"),
  ]);
  for (const f of [...files, list]) fs.rmSync(f);
  console.log("wrote", main, "and reel-no-voice.mp4");
}

fs.mkdirSync(OUT, { recursive: true });
if (mode === "shots") await stills(arg.split(",").map(Number));
else if (mode === "every") await stills();
else if (mode === "segment") {
  const [a, b, i] = arg.split(",").map(Number);
  await segment(a, b, path.join(OUT, `part${i}.mp4`));
} else await video();
