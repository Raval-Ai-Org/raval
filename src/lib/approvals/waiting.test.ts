import { describe, expect, it } from "vitest";
import { goesOut, presentWaiting, waitingPaths, withoutPosts } from "./waiting";

const WS = "11111111-1111-4111-8111-111111111111";
const mine = `workspace/${WS}/assets/a.jpg`;
const action = (id: string, item: string | null) => ({
  id,
  title: "From the plan",
  platform: "instagram",
  content_type: "image",
  planned_for: "2027-01-01T09:00:00.000Z",
  content_item_ids: item ? [item] : [],
});
const post = (id: string, meta: Record<string, unknown> = {}) => ({
  id,
  title: "A title",
  body: "Some\n\nwords",
  media_url: null,
  meta,
});

describe("presentWaiting", () => {
  it("shows the post's own picture and how many it has", () => {
    const paths = [mine, `workspace/${WS}/assets/b.jpg`];
    const [p] = presentWaiting({
      workspaceId: WS,
      actions: [action("a", "c")],
      content: [post("c", { asset_storage_paths: paths, campaign_name: "Winter" })],
      signed: new Map([[mine, "https://x/a.jpg"]]),
    });
    expect(p).toMatchObject({
      actionId: "a",
      contentItemId: "c",
      words: "Some words",
      campaign: "Winter",
      media: { url: "https://x/a.jpg", kind: "image", count: 2 },
    });
  });

  it("leaves out a step whose draft was deleted", () => {
    expect(
      presentWaiting({
        workspaceId: WS,
        actions: [action("a", "gone"), action("b", null)],
        content: [],
        signed: new Map(),
      }),
    ).toEqual([]);
  });

  it("never uses a file of another workspace, or a link that isn't https", () => {
    const other = "workspace/22222222-2222-4222-8222-222222222222/assets/a.jpg";
    expect(waitingPaths({ asset_storage_path: other }, WS)).toEqual([]);
    const [p] = presentWaiting({
      workspaceId: WS,
      actions: [action("a", "c")],
      content: [{ ...post("c", { asset_storage_path: other }), media_url: "javascript:alert(1)" }],
      signed: new Map([[other, "https://x/other.jpg"]]),
    });
    expect(p.media).toBeNull();
  });
});

it("takes decided posts out of the list and the count", () => {
  const posts = presentWaiting({
    workspaceId: WS,
    actions: [action("a", "c"), action("b", "d")],
    content: [post("c"), post("d")],
    signed: new Map(),
  });
  const left = withoutPosts({ posts, total: 14, planned: 0, canEdit: true }, new Set(["a", "zz"]));
  expect(left.posts.map((p) => p.actionId)).toEqual(["b"]);
  expect(left.total).toBe(13);
});

it("says when a post goes out in plain words", () => {
  const now = new Date(2026, 11, 29, 12);
  expect(goesOut(new Date(2026, 11, 29, 18, 30).toISOString(), now)).toMatch(/^Today, /);
  expect(goesOut(new Date(2026, 11, 30, 0, 5).toISOString(), now)).toMatch(/^Tomorrow, /);
  expect(goesOut(new Date(2027, 0, 5, 9).toISOString(), now)).toMatch(/5/);
  expect(goesOut(null)).toBe("No date yet");
  expect(goesOut("nonsense")).toBe("No date yet");
});
