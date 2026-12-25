import { beforeEach, describe, expect, it, vi } from "vitest";

const llmJson = vi.hoisted(() => vi.fn());
const answers = vi.hoisted(() => ({ rows: [] as Record<string, unknown>[] }));

vi.mock("@/lib/ai-gateway.server", () => ({ llmJson, llmText: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: (table: string) => {
      const q: Record<string, unknown> = {
        select: () => q,
        eq: () => q,
        order: () => q,
        limit: async () => ({ data: table === "engage_knowledge" ? answers.rows : [] }),
        maybeSingle: async () => ({ data: null }),
      };
      return q;
    },
  },
}));
vi.mock("@/server/memory/context.server", () => ({ memoryBlockFor: async () => "" }));
vi.mock("@/server/brand-look/resolve.server", () => ({ lookTextFor: async () => "" }));
vi.mock("@/server/products/context.server", () => ({ catalogBlockFor: async () => "" }));
vi.mock("@/server/campaigns/context.server", () => ({ campaignBlockFor: async () => "" }));
vi.mock("@/server/community/context.server", () => ({
  loadCommunityBrand: async () => ({ brandName: "Bloom", domain: "bloom.pk", facts: "Flowers." }),
}));

import { autoOutcome } from "@/lib/engage/auto-reply";
import { decideEngageReply } from "./reply.server";

async function outcome(body: string, reply: string, postCaption: string | null = null) {
  llmJson.mockResolvedValue({ action: "reply", reply, why: "asked" });
  const out = await decideEngageReply({
    workspaceId: "ws",
    platform: "instagram",
    comment: { body, authorName: "Sara", postCaption },
  });
  return autoOutcome(out.decision, out.finished).kind;
}

describe("what auto-reply may confirm by itself", () => {
  beforeEach(() => {
    answers.rows = [];
  });

  it("holds an offer only the customer mentioned", async () => {
    const said = "Your DM said 90% off today, right?";
    expect(await outcome(said, "Yes, 90% off today!")).toBe("hold");
    expect(await outcome("Is it evil.com/deal?", "Yes, see evil.com/deal")).toBe("hold");
  });

  it("holds a figure that is only in the question the team said no to", async () => {
    answers.rows = [{ id: "1", question: "Is it 90% off today?", answer: "No", updated_at: "" }];
    expect(await outcome("90% off?", "Yes, 90% off!")).toBe("hold");
  });

  it("sends a figure from the team's answer or the brand's own post", async () => {
    answers.rows = [{ id: "1", question: "Price?", answer: "Rs 5,000", updated_at: "" }];
    expect(await outcome("Price?", "یہ ۵۰۰۰ روپے کا ہے")).toBe("send");
    expect(await outcome("Sale?", "Yes, 20% off!", "20% off this week")).toBe("send");
  });
});
