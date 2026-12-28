// Builds the Android app: node build.mjs debug | apk | release
//   debug    an .apk to install on a phone, with the debugger open
//   apk      the same .apk people will get, signed with the upload key
//   release  a signed .aab for Google Play (needs android/keystore.properties)
// Everything large (Gradle's cache, build output) stays in MELLOX_ANDROID_HOME,
// by default H:/MelloxAndroid. See README.md.
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const android = join(here, "android");
const home = process.env.MELLOX_ANDROID_HOME ?? "H:/MelloxAndroid";
const kind = process.argv[2] ?? "debug";
const signed = kind !== "debug";
if (!["debug", "apk", "release"].includes(kind))
  throw new Error("Use: node build.mjs debug | apk | release");

const jdks = join(home, "jdk");
const jdk =
  process.env.JAVA_HOME ??
  (existsSync(jdks)
    ? join(jdks, readdirSync(jdks).find((name) => name.startsWith("jdk")) ?? "")
    : "");
const sdk = process.env.ANDROID_HOME ?? join(home, "sdk");
for (const [name, path] of [
  ["Java", jdk],
  ["The Android SDK", sdk],
])
  if (!path || !existsSync(path)) throw new Error(`${name} isn't in ${home}. See README.md.`);
if (signed && !existsSync(join(android, "keystore.properties")))
  throw new Error("No android/keystore.properties: a release needs the upload key. See README.md.");

const tmp = join(home, "tmp");
const output = join(home, "build");
for (const dir of [tmp, output]) mkdirSync(dir, { recursive: true });
const env = {
  ...process.env,
  JAVA_HOME: jdk,
  ANDROID_HOME: sdk,
  ANDROID_USER_HOME: join(home, "user"),
  GRADLE_USER_HOME: join(home, "gradle"),
  MELLOX_ANDROID_BUILD: output,
  TMP: tmp,
  TEMP: tmp,
};

function run(command, args, cwd) {
  const { status } = spawnSync(command, args, { cwd, env, stdio: "inherit", shell: false });
  if (status !== 0) process.exit(status ?? 1);
}

run(
  process.execPath,
  [join(here, "node_modules/@capacitor/cli/bin/capacitor"), "sync", "android"],
  here,
);
run(
  join(jdk, "bin", process.platform === "win32" ? "java.exe" : "java"),
  [
    "-classpath",
    join(android, "gradle/wrapper/gradle-wrapper.jar"),
    "org.gradle.wrapper.GradleWrapperMain",
    "--no-daemon",
    // The app only: Capacitor's own library has nothing else to hand over.
    ":app:testDebugUnitTest",
    { debug: ":app:assembleDebug", apk: ":app:assembleRelease", release: ":app:bundleRelease" }[
      kind
    ],
  ],
  android,
);

const [built, name] = {
  debug: ["outputs/apk/debug/app-debug.apk", "mellox-debug.apk"],
  apk: ["outputs/apk/release/app-release.apk", "mellox.apk"],
  release: ["outputs/bundle/release/app-release.aab", "mellox.aab"],
}[kind];
const from = [join(output, "app", built), join(android, "app/build", built)].find(existsSync);
if (!from) throw new Error(`Built, but ${built} wasn't found in ${output}.`);
const to = join(home, name);
copyFileSync(from, to);
console.log(`\n${to}`);
