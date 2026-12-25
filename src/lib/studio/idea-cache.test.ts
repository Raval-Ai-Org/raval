import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { StudioIdea } from "./ideas";

const mocks = vi.hoisted(() => ({ ideas: vi.fn(), brand: { products: "Tea" } as object }));
vi.mock("./client", () => ({
  studioApi: { ideas: mocks.ideas },
  readBrandPayload: () => mocks.brand,
}));

const WS = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";

const idea = (title: string): StudioIdea => ({
  id: title,
  type: "image",
  title,
  why: "",
  brief: "brief",
  platforms: ["instagram"],
  source: "pillar",
});
const answer = (titles: string[], generated = "model") => ({
  ideas: titles.map(idea),
  generated,
  cached: false,
});

/** A browser window with working storage; keys are own properties, as in a browser. */
function fakeWindow() {
  const target = new EventTarget() as EventTarget & Record<string, unknown>;
  const storage = Object.create({
    getItem(this: Record<string, string>, k: string) {
      return Object.hasOwn(this, k) ? this[k] : null;
    },
    setItem(this: Record<string, string>, k: string, v: string) {
      this[k] = v;
    },
    removeItem(this: Record<string, string>, k: string) {
      delete this[k];
    },
  }) as Storage;
  target.location = { pathname: `/w/${WS}/app` };
  target.localStorage = storage;
  vi.stubGlobal("window", target);
  vi.stubGlobal("localStorage", storage);
  return { target, storage };
}

let env: ReturnType<typeof fakeWindow>;
let cache: typeof import("./idea-cache");

beforeEach(async () => {
  vi.resetModules();
  mocks.ideas.mockReset();
  mocks.brand = { products: "Tea" };
  env = fakeWindow();
  cache = await import("./idea-cache");
});
afterEach(() => vi.unstubAllGlobals());

describe("idea cache", () => {
  it("keeps a batch, also after a reload", async () => {
    mocks.ideas.mockResolvedValue(answer(["Spring tea"]));
    await cache.loadIdeas(WS);
    expect(cache.cachedIdeas(WS)?.fresh).toBe(true);
    vi.resetModules();
    const reloaded = await import("./idea-cache");
    expect(reloaded.cachedIdeas(WS)?.ideas.map((i) => i.title)).toEqual(["Spring tea"]);
  });

  it("hides a batch made for the brand as it was", async () => {
    mocks.ideas.mockResolvedValue(answer(["Spring tea"]));
    await cache.loadIdeas(WS);
    mocks.brand = { products: "Coffee" };
    expect(cache.cachedIdeas(WS)).toBeNull();
  });

  it("forgets this workspace's batches when the brand is saved", async () => {
    mocks.ideas.mockResolvedValue(answer(["Spring tea"]));
    await cache.loadIdeas(WS, "image");
    await cache.loadIdeas(OTHER);
    env.target.dispatchEvent(new Event("brand-dna:saved"));
    expect(cache.cachedIdeas(WS, "image")).toBeNull();
    expect(cache.cachedIdeas(OTHER)).not.toBeNull();
  });

  it("does not keep an answer that was on its way when the brand was saved", async () => {
    let finish = (_: unknown) => {};
    mocks.ideas.mockReturnValue(new Promise((r) => (finish = r)));
    const loading = cache.loadIdeas(WS);
    env.target.dispatchEvent(new Event("brand-dna:saved"));
    finish(answer(["Spring tea"]));
    await loading;
    expect(cache.cachedIdeas(WS)).toBeNull();
  });

  it("shows stand-in ideas once and keeps the batch in hand", async () => {
    mocks.ideas.mockResolvedValueOnce(answer(["Visual moment: tea"], "fallback"));
    expect(await cache.loadIdeas(WS)).toHaveLength(1);
    expect(cache.cachedIdeas(WS)).toBeNull();

    mocks.ideas.mockResolvedValueOnce(answer(["Spring tea"]));
    await cache.loadIdeas(WS);
    mocks.ideas.mockResolvedValueOnce(answer(["Visual moment: tea"], "fallback"));
    await cache.loadIdeas(WS, undefined, { refresh: true });
    expect(cache.cachedIdeas(WS)?.ideas.map((i) => i.title)).toEqual(["Spring tea"]);
  });

  it("asks for ideas unlike the saved, shown and latest skipped ones", async () => {
    env.storage.setItem(`studio:ideas-saved:${WS}`, JSON.stringify([idea("Saved one")]));
    env.storage.setItem(
      `studio:ideas-dismissed:${WS}`,
      JSON.stringify(Array.from({ length: 40 }, (_, i) => ({ id: `${i}`, title: `Skip ${i}` }))),
    );
    mocks.ideas.mockResolvedValue(answer(["Shown one"]));
    await cache.loadIdeas(WS);
    expect(mocks.ideas.mock.calls[0][0].dismissed).not.toContain("Shown one");
    await cache.loadIdeas(WS, undefined, { refresh: true });

    const sent = mocks.ideas.mock.calls[1][0].dismissed as string[];
    expect(sent).toHaveLength(30);
    expect(sent).toEqual(expect.arrayContaining(["Saved one", "Shown one"]));
    expect(sent.at(-1)).toBe("Skip 39");
    expect(sent).not.toContain("Skip 0");
  });
});
