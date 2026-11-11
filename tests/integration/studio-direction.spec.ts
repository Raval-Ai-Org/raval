import { test, expect } from "@playwright/test";

/**
 * Studio's Direction tab and the direction a finished piece shows (ADR-0047),
 * rendered with sample data at /studio-lab (dev only, no sign-in). Choosing
 * a direction is free and draws nothing before Generate.
 */

async function openScene(page: import("@playwright/test").Page, scene: string) {
  await page.goto(`/studio-lab?scene=${scene}`, { waitUntil: "domcontentloaded" });
  await expect(page.locator("[data-ready='true']")).toBeVisible({ timeout: 120_000 });
}

test.describe("Studio creative direction", () => {
  test.use({ viewport: { width: 1300, height: 1000 } });
  test.setTimeout(180_000);

  test("the Direction pill opens three directions for the picked kind", async ({ page }) => {
    await openScene(page, "brief-direction");
    await page.getByRole("button", { name: /^Direction/ }).click();
    const panel = page.getByTestId("studio-direction");
    await expect(panel).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole("tab", { name: "Direction" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    const kinds = panel.getByRole("group", { name: "Kind of creative" });
    await expect(kinds.getByRole("button", { name: "Premium product" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    const cards = panel.getByRole("radiogroup", { name: "Direction" }).getByRole("radio");
    await expect(cards).toHaveCount(4);
    await expect(cards.first()).toHaveAttribute("aria-checked", "true");
    await cards.nth(2).click();
    await expect(cards.nth(2)).toHaveAttribute("aria-checked", "true");
    await expect(cards.first()).toHaveAttribute("aria-checked", "false");
    await kinds.getByRole("button", { name: "Auto" }).click();
    await expect(cards.first()).toHaveAttribute("aria-checked", "true");
  });

  test("a finished piece names the direction it was made with", async ({ page }) => {
    await openScene(page, "review-direction");
    await expect(page.getByText(/^Direction: /).first()).toBeVisible({ timeout: 30_000 });
  });
});
