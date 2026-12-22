import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ notifyAdmins: vi.fn() }));
vi.mock("@/server/billing/notify.server", () => ({ notifyAdmins: mocks.notifyAdmins }));

import { sendAlert, setAlertSink } from "./alerts";

let n = 0;
const alert = (over = {}) => ({
  key: `test:${++n}`,
  severity: "critical" as const,
  title: "KIE balance is empty",
  detail: "$0.00 left.",
  ...over,
});

beforeEach(() => {
  mocks.notifyAdmins.mockReset().mockResolvedValue(undefined);
  setAlertSink(null);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("sendAlert", () => {
  it("emails staff only for an alert that asks for it, once per quiet window", async () => {
    vi.stubEnv("ALERT_WEBHOOK_URL", "");
    await sendAlert(alert());
    expect(mocks.notifyAdmins).not.toHaveBeenCalled();
    const funds = alert({ email: true, action: ["Top up", "https://kie.ai/billing"] });
    expect(await sendAlert(funds)).toBe(true);
    expect(await sendAlert(funds)).toBe(false);
    expect(mocks.notifyAdmins).toHaveBeenCalledOnce();
    expect(mocks.notifyAdmins).toHaveBeenCalledWith({
      subject: "KIE balance is empty",
      text: "$0.00 left.",
      action: ["Top up", "https://kie.ai/billing"],
    });
  });

  it("still emails when the chat webhook fails", async () => {
    vi.stubEnv("ALERT_WEBHOOK_URL", "https://hooks.example.com/x");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("down");
      }),
    );
    expect(await sendAlert(alert({ email: true }))).toBe(true);
    expect(mocks.notifyAdmins).toHaveBeenCalledOnce();
  });
});
