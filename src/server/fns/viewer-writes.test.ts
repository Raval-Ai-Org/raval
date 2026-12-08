// A viewer reads. These functions change data or start work, so each must ask
// for the editor role before touching anything.
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  addCompetitorWatch,
  removeCompetitorWatch,
  runCompetitorWatchNow,
} from "./competitor-watch";
import { createContentItem } from "./content";
import { createScheduledJob, runScheduledJobNow, updateScheduledJob } from "./schedules";

const mocks = vi.hoisted(() => ({ role: vi.fn(), write: vi.fn(), db: undefined as unknown }));
vi.mock("@/server/middleware", () => ({
  runMiddleware: async () => ({ supabase: mocks.db, userId: "viewer", claims: {} }),
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/server/rate-limit", () => ({ rateLimitFor: () => ({}) }));
vi.mock("@/server/workspace-access.server", () => ({ requireWorkspaceRole: mocks.role }));
vi.mock("@/server/assets/storage.server", () => ({ signStoragePaths: vi.fn() }));
vi.mock("@/server/studio/context.server", () => ({
  loadStudioContext: vi.fn(),
  invalidateStudioContext: vi.fn(),
}));

const id = "11111111-1111-4111-8111-111111111111";
const workspaceId = "22222222-2222-4222-8222-222222222222";

beforeEach(() => {
  mocks.write.mockReset();
  mocks.role.mockReset().mockRejectedValue(new Error("Editor role required"));
  // Reads answer with the row's workspace; any write is recorded.
  const builder = {
    select: () => builder,
    eq: () => builder,
    maybeSingle: async () => ({ data: { workspace_id: workspaceId } }),
    insert: mocks.write,
    update: mocks.write,
    delete: mocks.write,
  };
  mocks.db = { from: () => builder };
});

describe("viewer writes", () => {
  it.each([
    ["createContentItem", () => createContentItem.invoke({ workspaceId })],
    ["addCompetitorWatch", () => addCompetitorWatch.invoke({ workspaceId, url: "example.com" })],
    ["removeCompetitorWatch", () => removeCompetitorWatch.invoke({ id })],
    ["runCompetitorWatchNow", () => runCompetitorWatchNow.invoke({ id })],
    [
      "createScheduledJob",
      () =>
        createScheduledJob.invoke({
          workspaceId,
          title: "Weekly",
          nextRunAt: "2027-01-01T10:00:00.000Z",
        }),
    ],
    ["updateScheduledJob", () => updateScheduledJob.invoke({ id, patch: { active: false } })],
    ["runScheduledJobNow", () => runScheduledJobNow.invoke({ id })],
  ])("%s refuses a viewer", async (_name, call) => {
    await expect(call()).rejects.toThrow("Editor role required");
    expect(mocks.role).toHaveBeenCalledWith(expect.anything(), workspaceId, "editor");
    expect(mocks.write).not.toHaveBeenCalled();
  });
});
