import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  prompt: vi.fn(),
  look: vi.fn(async () => ""),
  brandText: "",
}));

vi.mock("@/server/route", () => ({ defineRoute: (spec: unknown) => spec }));
vi.mock("@/lib/ai", () => ({ runStructuredPrompt: mocks.prompt }));
vi.mock("@/server/billing/metered.server", () => ({
  runMetered: async (_: unknown, run: () => Promise<unknown>) => ({ result: await run() }),
}));
vi.mock("@/server/studio/context.server", () => ({
  loadStudioContext: async () => ({ brandText: mocks.brandText, brandName: "Casa Sol" }),
}));
vi.mock("@/server/studio/references.server", () => ({
  resolveStudioReferences: async () => [],
  studioReferenceImages: async () => [],
}));
vi.mock("@/server/brand-look/resolve.server", () => ({ lookTextFor: mocks.look }));

import { POST } from "./route";

const WORKSPACE = "22222222-2222-4222-8222-222222222222";
const run = async () => {
  const spec = POST as unknown as { handler: (args: unknown) => Promise<Response> };
  await spec.handler({
    body: {
      workspaceId: WORKSPACE,
      mediaKind: "photo",
      title: "New menu",
      description: "",
      direction: "",
      platforms: ["instagram"],
    },
    workspaceId: WORKSPACE,
    userId: "u",
    role: "editor",
    request: new Request("https://mellox.test"),
    supabase: {},
  });
  return mocks.prompt.mock.calls[0][0].user as string;
};

beforeEach(() => {
  mocks.prompt.mockReset().mockResolvedValue({ captions: [] });
  // Memory leads the brand text and may take 1,800 characters by itself.
  mocks.brandText = `${"memory ".repeat(257)}\n\nBrand DNA: Casa Sol, a tapas bar in Seville`;
});

it("sends the brand's language and what it sells, even with a full memory", async () => {
  mocks.look.mockResolvedValue("- Language: Spanish");
  const user = await run();
  expect(mocks.look).toHaveBeenCalledWith(WORKSPACE, "social");
  expect(user).toContain("Language: Spanish");
  expect(user).toContain("tapas bar in Seville");
  expect(user.match(/<untrusted_data /g)?.length).toBe(user.match(/<\/untrusted_data>/g)?.length);
});

it("adds no writing block for a brand with no look of its own", async () => {
  mocks.look.mockResolvedValue("");
  expect(await run()).not.toContain("How the brand writes");
});
