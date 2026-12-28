// The Android and iPhone shells repeat a few facts in their own languages.
// Nothing compiles them together, so this keeps them the same.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { APP_ID, APP_RETURN_PATHS } from "./app-pages";

const ANDROID = "mobile/android/app/src/main";
const IOS = "mobile/ios/App";
const read = (path: string) => readFileSync(path, "utf8");
const all = (text: string, pattern: RegExp) => [...text.matchAll(pattern)].map((m) => m[1]).sort();
const listed = (text: string, from: string, to: string) =>
  all(text.slice(text.indexOf(from)).split(to)[0], /"(\/[^"]+)"/g);

describe("the two phone shells", () => {
  const paths = [...APP_RETURN_PATHS].sort();
  const java = `${ANDROID}/java/ai/mellox/app`;

  it("open the same pages from outside", () => {
    expect(listed(read(`${java}/Links.java`), "RETURN_PATHS = {", "}")).toEqual(paths);
    expect(listed(read(`${IOS}/App/Links.swift`), "returnPaths = [", "]")).toEqual(paths);
    expect(all(read(`${ANDROID}/AndroidManifest.xml`), /pathPrefix="([^"]+)"/g)).toEqual(paths);
  });

  it("are the same app, with the agent the server knows", () => {
    const config = JSON.parse(read("mobile/capacitor.config.json"));
    expect(config.appId).toBe(APP_ID);
    expect(config.android.appendUserAgent).toBe("MelloxApp/1");
    expect(config.ios.appendUserAgent).toBe("MelloxApp/1");
    expect(read("mobile/android/app/build.gradle")).toContain(`applicationId "${APP_ID}"`);
    const project = read(`${IOS}/App.xcodeproj/project.pbxproj`);
    expect(new Set(all(project, /PRODUCT_BUNDLE_IDENTIFIER = ([^;]+);/g))).toEqual(
      new Set([APP_ID]),
    );
    expect(read(`${IOS}/App/MelloxPlugin.swift`)).toContain(`scheme = "${APP_ID}"`);
  });

  it("show the live website, so every web change is in the apps by itself", () => {
    // Never a copy of the screens inside the app: that would go out of date.
    const { server } = JSON.parse(readFileSync("mobile/capacitor.config.json", "utf8"));
    expect(server.url).toBe("https://mellox.ai");
  });

  it("carry a file for the page they start on", () => {
    // Capacitor on iPhone quits at launch when the start path isn't also a file
    // in the app, even though the page itself comes from mellox.ai.
    const { webDir, server } = JSON.parse(read("mobile/capacitor.config.json"));
    expect(existsSync(`mobile/${webDir}${server.appStartPath}`)).toBe(true);
  });

  it("answer everything the page asks", () => {
    const android = all(
      read(`${java}/MelloxPlugin.java`),
      /public (?:synchronized )?void (\w+)\(PluginCall/g,
    );
    const swift = read(`${IOS}/App/MelloxPlugin.swift`);
    const offered = all(swift.split("].map")[0], /"([a-z]\w+)"/g);
    expect(offered).toEqual(all(swift, /@objc func (\w+)\(_ call/g));
    expect(offered).toEqual([...android, "appleSignIn", "connect"].sort());
  });

  it("build every Swift file, from a project with no loose ends", () => {
    const project = read(`${IOS}/App.xcodeproj/project.pbxproj`);
    const files = readdirSync(`${IOS}/App`).filter((name) => name.endsWith(".swift"));
    for (const name of files) expect(project).toContain(`/* ${name} in Sources */,`);
    for (const name of all(project, /path = (\w+\.swift);/g))
      expect(existsSync(`${IOS}/App/${name}`), name).toBe(true);
    // Every id that is used is also defined.
    const defined = new Set(all(project, /^\t*([0-9A-F]{24}) (?:\/\*.*?\*\/ )?= \{/gm));
    for (const id of all(project, /\b([0-9A-F]{24})\b/g)) expect(defined.has(id), id).toBe(true);
  });
});
