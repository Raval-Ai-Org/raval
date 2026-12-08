import { beforeEach, expect, it, vi } from "vitest";
import { UpgradeRequiredError } from "@/server/billing/errors";

const mocked = vi.hoisted(() => ({ gate: vi.fn(), run: vi.fn() }));

vi.mock("@/server/route", () => ({ defineRoute: (config: unknown) => config }));
vi.mock("@/server/api-auth", () => ({ jsonError: vi.fn() }));
vi.mock("@/server/billing/metered.server", () => ({ beginDeferredMetered: mocked.gate }));
vi.mock("@/server/agents/service", () => ({ runWorker: mocked.run }));

import { POST } from "./route";

const call = () =>
  (POST as unknown as { handler: (ctx: unknown) => Promise<unknown> }).handler({
    body: { worker: "content-fit", contentItemId: "item" },
    workspaceId: "workspace",
    userId: "user",
    role: "editor",
  });

beforeEach(() => vi.clearAllMocks());

it("does not run content-fit's model without a plan", async () => {
  mocked.gate.mockRejectedValue(
    new UpgradeRequiredError({ feature: "studio", requiredPlan: "starter", currentPlan: "free" }),
  );
  await expect(call()).rejects.toBeInstanceOf(UpgradeRequiredError);
  expect(mocked.run).not.toHaveBeenCalled();
});
