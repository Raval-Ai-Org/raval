import { expect, test } from "@playwright/test";

/** The Projects page with none, one, a few and many brands (/projects-lab, dev only). */
const SIZES = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
];

for (const viewport of SIZES) {
  test(`projects lays out for any number of brands at ${viewport.width}`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize(viewport);
    for (const n of [0, 1, 3, 31]) {
      await page.goto(`/projects-lab?n=${n}&setup=1`, { waitUntil: "domcontentloaded" });
      await expect(page.getByTestId("brands-hero").getByRole("heading")).toBeVisible();
      await expect(page.getByTestId("plan-pill")).toBeVisible();
      await expect(page.locator("[data-solo-brand]")).toHaveCount(n === 1 ? 1 : 0);
      await expect(page.locator("[data-brand-tile]")).toHaveCount(n < 2 ? 0 : Math.min(n, 12));
      await expect(page.getByRole("textbox", { name: "Search brands" })).toHaveCount(n > 6 ? 1 : 0);
      const spill = await page.evaluate(() =>
        [...document.querySelectorAll("header a, header button, main button")].some(
          (el) => el.getBoundingClientRect().right > window.innerWidth + 1,
        ),
      );
      expect(spill).toBe(false);
    }
    // A click before the page is interactive does nothing, so retry until the list grows.
    const more = page.getByRole("button", { name: "Show all 31" });
    await expect(async () => {
      if (await more.isVisible()) await more.click({ timeout: 2_000 });
      await expect(page.locator("[data-brand-tile]")).toHaveCount(31, { timeout: 2_000 });
    }).toPass();
    await page.getByRole("textbox", { name: "Search brands" }).fill("khaadi");
    await expect(page.locator("[data-brand-tile]")).toHaveCount(3);
    await page.getByRole("button", { name: "Show as a list" }).click();
    await expect(page.locator("#your-brands li")).toHaveCount(3);
  });
}
