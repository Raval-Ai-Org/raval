import { expect, test } from "@playwright/test";

// The web Home as a command center (sample data, no sign-in): what to do next,
// ideas from the brand itself, real numbers, and nothing to scroll through.
test.use({ viewport: { width: 1440, height: 1000 } });

test("Home shows what is next, the brand's own ideas and its numbers", async ({ page }) => {
  await page.goto("/home-lab?scene=done", { waitUntil: "domcontentloaded", timeout: 180_000 });
  await expect(page.getByTestId("home-next").getByRole("button")).not.toHaveCount(0);
  await expect(page.getByTestId("home-results")).toContainText("48.2k");
  await expect(page.getByTestId("home-lately")).toBeVisible();
  // Its ideas are drawn for it, never another business's finished post.
  const swipe = page.getByRole("button", { name: "Swipe ideas" });
  await expect(swipe.locator("[data-layout]")).not.toHaveCount(0);
  await expect(swipe).toContainText("Acme Coffee");
  await expect(swipe.locator('img[src*="/Home/wall/"]')).toHaveCount(0);
  await expect(page.getByText("Creator videos")).toHaveCount(0);
  await expect(page.getByText("Your brand's brain")).toHaveCount(0);
  // Everything but the Autopilot card, last on the page, is there without a scroll.
  const { above, seen } = await page.locator("[data-home-scroll]").evaluate((el) => ({
    above:
      el.querySelector('[data-tour="autopilot"]')!.getBoundingClientRect().top -
      el.getBoundingClientRect().top,
    seen: el.clientHeight,
  }));
  expect(above).toBeLessThanOrEqual(seen);
});

test("a brand with nothing connected is asked to connect, not shown zeros", async ({ page }) => {
  await page.goto("/home-lab?scene=results-none", {
    waitUntil: "domcontentloaded",
    timeout: 180_000,
  });
  const results = page.getByTestId("home-results");
  await expect(results.getByRole("button", { name: /Connect accounts/ })).toBeVisible();
  await expect(results.getByRole("button", { name: /Connect Google/ })).toBeVisible();
  await expect(page.getByTestId("home-next")).toContainText("Connect your social accounts");
});
