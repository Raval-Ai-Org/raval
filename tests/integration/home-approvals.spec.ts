import { devices, expect, test } from "@playwright/test";
import { openAppUi, prepareAppUi } from "../fixtures/app-ui";

/**
 * Home's approvals in the real app shell (ApprovalsRow + useWaitingPosts), at
 * phone and computer width: a press sends one decision, Skip can be taken back
 * before anything is sent, and a refusal brings the post back.
 */

const post = (n: number) => ({
  actionId: `00000000-0000-4000-8000-00000000010${n}`,
  contentItemId: `00000000-0000-4000-8000-00000000020${n}`,
  title: `Post number ${n}`,
  words: "Some words.",
  platform: "instagram",
  contentType: "image",
  plannedFor: "2030-01-01T09:00:00.000Z",
  campaign: null,
  media: null,
});

for (const [name, size] of [
  ["phone", devices["Pixel 7"].viewport],
  ["computer", { width: 1440, height: 900 }],
] as const) {
  test(`approve, undo a skip, and a refusal (${name})`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize(size);
    await prepareAppUi(page, "light");
    const waiting = [post(1), post(2), post(3)];
    const sent: { actionId: string; decision: string }[] = [];
    let refuse = false;
    await page.context().route("**/api/rpc/autopilot/getWaitingPosts", (route) =>
      route.fulfill({
        json: { result: { posts: waiting, total: waiting.length, planned: 0, canEdit: true } },
      }),
    );
    await page.context().route("**/api/rpc/autopilot/decideAutopilotAction", async (route) => {
      const body = JSON.stringify(route.request().postDataJSON());
      const actionId = waiting.find((p) => body.includes(p.actionId))!.actionId;
      sent.push({ actionId, decision: /"decision":"(\w+)"/.exec(body)![1] });
      if (refuse)
        return route.fulfill({ status: 409, json: { error: "That piece just changed." } });
      waiting.splice(
        waiting.findIndex((p) => p.actionId === actionId),
        1,
      );
      return route.fulfill({ json: { result: { ok: true } } });
    });
    await openAppUi(page);
    const card = (n: number) => page.getByRole("article", { name: `Post number ${n}` });
    await expect(page.locator("[data-approval]")).toHaveCount(3, { timeout: 30_000 });

    await card(1).getByRole("button", { name: "Approve" }).click();
    await expect(card(1)).toHaveCount(0);
    await expect.poll(() => sent).toEqual([{ actionId: post(1).actionId, decision: "approve" }]);

    // Skip, then Undo: the post is back and nothing was sent.
    await card(2).getByRole("button", { name: "Skip" }).click();
    await expect(card(2)).toHaveCount(0);
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(card(2)).toHaveCount(1);
    await page.waitForTimeout(5_500);
    expect(sent).toHaveLength(1);

    // Skip and leave it: sent once the time to take it back has passed.
    await card(2).getByRole("button", { name: "Skip" }).click();
    await expect.poll(() => sent.length, { timeout: 8_000 }).toBe(2);
    expect(sent[1]).toEqual({ actionId: post(2).actionId, decision: "skip" });
    await expect(card(2)).toHaveCount(0);

    refuse = true;
    await card(3).getByRole("button", { name: "Approve" }).click();
    await expect(page.getByText("That didn't go through")).toBeVisible();
    await expect(card(3)).toHaveCount(1);
  });
}
