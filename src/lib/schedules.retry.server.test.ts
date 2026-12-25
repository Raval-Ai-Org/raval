import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  job: {} as Record<string, unknown>,
  member: vi.fn(),
  insert: vi.fn(),
  model: vi.fn(),
  metered: vi.fn(),
  context: vi.fn(),
  look: vi.fn(),
  patches: [] as Record<string, unknown>[],
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    rpc: async () => ({ data: m.job.active === false ? [] : [{ ...m.job }], error: null }),
    from: (table: string) => {
      if (table === "workspace_members")
        return { select: () => ({ eq: () => ({ eq: () => ({ maybeSingle: m.member }) }) }) };
      if (table === "content_items")
        return { insert: () => ({ select: () => ({ single: m.insert }) }) };
      if (table === "scheduled_jobs")
        return {
          update: (patch: Record<string, unknown>) => ({
            eq: async () => {
              m.patches.push(patch);
              Object.assign(m.job, patch);
              return { error: null };
            },
          }),
        };
      throw new Error(`unexpected table ${table}`);
    },
  },
}));
vi.mock("./ai", () => ({ runStructuredPrompt: m.model }));
vi.mock("./ai/prompts", () => ({ SCHEDULE_SYSTEMS: {} }));
vi.mock("@/server/studio/context.server", () => ({ loadStudioContext: m.context }));
vi.mock("@/server/brand-look/resolve.server", () => ({ lookTextFor: m.look }));
vi.mock("@/server/billing/metered.server", () => ({ runMetered: m.metered }));

import { runDueScheduledJobs } from "./schedules.server";
import { BrandFrozenError } from "@/server/billing/errors";
import { HttpError } from "@/server/http-error";

const SLOT = "2026-12-24T09:00:00.000Z";
const at = (iso: string) => vi.setSystemTime(new Date(iso));

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  at("2026-12-24T09:00:30.000Z");
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  m.patches = [];
  m.job = {
    id: "job-1",
    workspace_id: "w",
    title: "Daily post",
    task_type: "social-post",
    channel: null,
    agent: "spark",
    cadence: "daily",
    prompt: null,
    next_run_at: SLOT,
    created_by: "u",
    run_count: 0,
    active: true,
    meta: { note: "kept" },
  };
  m.member.mockResolvedValue({ data: { role: "editor" }, error: null });
  m.insert.mockResolvedValue({ data: { id: "c1" }, error: null });
  m.model.mockResolvedValue({ body: "Hello" });
  m.context.mockResolvedValue({ brandText: "Sells oak tables" });
  m.look.mockResolvedValue("Write in Arabic");
  m.metered.mockImplementation(async (_a, run) => ({ result: await run({}) }));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("a failing schedule", () => {
  it("tries three times with longer waits, then waits for its next slot", async () => {
    m.insert.mockResolvedValue({ data: null, error: { message: "insert refused" } });
    await runDueScheduledJobs();
    expect(m.job.next_run_at).toBe("2026-12-24T09:15:30.000Z");
    at("2026-12-24T09:16:00.000Z");
    await runDueScheduledJobs();
    expect(m.job.next_run_at).toBe("2026-12-24T09:46:00.000Z");
    at("2026-12-24T09:46:10.000Z");
    await runDueScheduledJobs();
    expect(m.model).toHaveBeenCalledTimes(3);
    // The hour does not drift, and the reason stays on the row.
    expect(m.job).toMatchObject({
      next_run_at: "2026-12-25T09:00:00.000Z",
      active: true,
      last_run_status: "error",
      meta: { note: "kept" },
    });
    expect(m.job.last_run_error).toContain("insert refused");
    expect(m.job.last_run_error).toContain("Tried 3 times");
    // Every try has its own key: the failed one gave its hold back.
    expect(new Set(m.metered.mock.calls.map(([a]) => a.idempotencyKey)).size).toBe(3);
  });

  it("keeps the slot and clears the count once a retry works", async () => {
    m.model.mockRejectedValueOnce(new Error("bad answer"));
    await runDueScheduledJobs();
    at("2026-12-24T09:16:00.000Z");
    await runDueScheduledJobs();
    expect(m.job).toMatchObject({
      last_run_status: "ok",
      last_run_error: null,
      next_run_at: "2026-12-25T09:00:00.000Z",
      meta: { note: "kept" },
    });
  });

  it("starts the count again when a person moves the time", async () => {
    m.model.mockRejectedValue(new Error("bad answer"));
    await runDueScheduledJobs();
    m.job.next_run_at = "2026-12-24T10:00:00.000Z";
    at("2026-12-24T10:00:10.000Z");
    await runDueScheduledJobs();
    expect(m.job.meta).toMatchObject({
      retry: { failures: 1, slot: "2026-12-24T10:00:00.000Z" },
    });
  });

  it("stops a one-time job after the third failure and says so", async () => {
    m.job.cadence = "once";
    m.model.mockRejectedValue(new Error("bad answer"));
    for (const time of ["09:00:30", "09:20:00", "10:00:00", "11:00:00"]) {
      at(`2026-12-24T${time}.000Z`);
      await runDueScheduledJobs();
    }
    expect(m.model).toHaveBeenCalledTimes(3);
    expect(m.job).toMatchObject({ active: false, last_run_status: "error" });
    expect(m.job.last_run_error).toContain("This schedule has stopped");
  });

  it("does not retry a refusal: no plan, no editor, or a charge that already exists", async () => {
    for (const refuse of [
      () => m.metered.mockRejectedValueOnce(new BrandFrozenError()),
      () => m.metered.mockRejectedValueOnce(new HttpError(409, "already completed")),
      () => m.member.mockResolvedValueOnce({ data: null, error: null }),
    ]) {
      m.job.next_run_at = SLOT;
      refuse();
      await runDueScheduledJobs();
      expect(m.job.next_run_at).toBe("2026-12-25T09:00:00.000Z");
    }
    expect(m.model).not.toHaveBeenCalled();
  });

  it("retries when the role could not be read", async () => {
    m.member.mockResolvedValueOnce({ data: null, error: { message: "down" } });
    await runDueScheduledJobs();
    expect(m.job.next_run_at).toBe("2026-12-24T09:15:30.000Z");
  });

  it("moves an AI visibility monitor with no address to its next slot", async () => {
    Object.assign(m.job, { task_type: "geo-scan", cadence: "weekly" });
    await runDueScheduledJobs();
    expect(m.job.next_run_at).toBe("2026-12-31T09:00:00.000Z");
    expect(m.job.last_run_error).toContain("no website URL");
  });
});

describe("the brand a scheduled draft is written from", () => {
  it("uses the workspace's own look, language and brand, look first", async () => {
    await runDueScheduledJobs();
    expect(m.context).toHaveBeenCalledWith(expect.anything(), "w", null);
    expect(m.look).toHaveBeenCalledWith("w", "social");
    const { user } = m.model.mock.calls[0][0];
    expect(user).toContain("Sells oak tables");
    expect(user.indexOf("Write in Arabic")).toBeLessThan(user.indexOf("Sells oak tables"));
    expect(user.indexOf("Write in Arabic")).toBeGreaterThan(-1);
  });

  it("retries instead of writing a generic draft when the brand can't be read", async () => {
    m.context.mockRejectedValueOnce(new Error("down"));
    await runDueScheduledJobs();
    expect(m.model).not.toHaveBeenCalled();
    expect(m.job.next_run_at).toBe("2026-12-24T09:15:30.000Z");
  });
});
