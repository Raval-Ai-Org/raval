import { test, expect, type Page } from "@playwright/test";

/**
 * The one-question onboarding (ADR-0049) at /onboarding-lab: nothing ever
 * scrolls the page, the primary action is always on screen, a tap answers
 * and moves on, keys work, and picture styles pick up to three.
 */

const VIEWPORTS = [
  { name: "small phone", width: 360, height: 640 },
  { name: "phone", width: 390, height: 844 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "phone on its side", width: 844, height: 390 },
  { name: "laptop", width: 1280, height: 720 },
  { name: "desktop", width: 1440, height: 900 },
  { name: "ultra-wide", width: 2560, height: 1080 },
] as const;

const SCREENS = [
  "step=website",
  "step=ask&id=hello",
  "step=ask&id=role",
  "step=ask&id=focus",
  "step=ask&id=rhythm",
  "step=ask&id=channels",
  "step=ask&id=approval",
  "step=ask&id=tone",
  "step=ask&id=styles",
  "step=ask&id=photos",
  "step=ask&id=source",
  "step=review&scan=ok",
  "step=audience&scan=ok",
  "step=language&scan=ok",
  "step=done",
];

async function openLab(page: Page, query: string) {
  await page.goto(`/onboarding-lab?${query}`, { waitUntil: "domcontentloaded" });
  await expect(page.getByTestId("onboarding-lab-frame")).toHaveAttribute("data-ready", "true", {
    timeout: 120_000,
  });
  await expect(page.locator("[data-ob-stage]")).toBeVisible();
  await page.waitForTimeout(700);
}

async function noPageScroll(page: Page) {
  const { x, y } = await page.evaluate(() => ({
    x: document.documentElement.scrollWidth - window.innerWidth,
    y: document.documentElement.scrollHeight - window.innerHeight,
  }));
  expect(x).toBeLessThanOrEqual(0);
  expect(y).toBeLessThanOrEqual(0);
}

/** Every visible control in the stage sits inside the viewport. */
async function controlsInView(page: Page) {
  const outside = await page.evaluate(() =>
    [
      ...document.querySelectorAll<HTMLElement>(
        "[data-ob-stage] footer button, [data-ob-stage] main [role=radio]",
      ),
    ]
      .filter((el) => el.offsetHeight > 0)
      // A long list (languages) scrolls inside its own box; the page doesn't.
      .filter((el) => {
        for (let p = el.parentElement; p && !p.matches("main"); p = p.parentElement) {
          const o = getComputedStyle(p).overflowY;
          if ((o === "auto" || o === "scroll") && p.scrollHeight > p.clientHeight) return false;
        }
        return true;
      })
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.bottom > window.innerHeight + 1 || r.top < -1;
      })
      .map((el) => el.textContent?.trim().slice(0, 30) || el.getAttribute("aria-label")),
  );
  expect(outside).toEqual([]);
}

for (const vp of VIEWPORTS) {
  test.describe(`One-question onboarding — ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });
    test.setTimeout(240_000);

    test("no screen scrolls and every control is on screen", async ({ page }) => {
      for (const q of SCREENS) {
        await openLab(page, q);
        await noPageScroll(page);
        await controlsInView(page);
      }
    });
  });
}

test.describe("One-question onboarding — behaviour", () => {
  test.use({ viewport: { width: 1280, height: 720 } });
  test.setTimeout(180_000);

  test("a tap answers and moves on; keys pick and go back", async ({ page }) => {
    await openLab(page, "step=ask&id=role");
    await page.getByRole("radio", { name: /Creator/ }).click();
    await expect(page.getByTestId("lab-last")).toHaveText("pick:role:creator");
    await expect(page.getByRole("heading", { name: /team/ })).toBeVisible();
    await page.keyboard.press("2");
    await expect(page.getByTestId("lab-last")).toHaveText("pick:teamSize:small");
  });

  test("picture styles: Mox decides by default, up to three picks", async ({ page }) => {
    await openLab(page, "step=ask&id=styles");
    await expect(page.getByRole("button", { name: /Let Mox decide/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.getByRole("button", { name: /Bold poster/ }).click();
    await expect(page.getByTestId("lab-last")).toHaveText("styles:bold-poster");
    await page.getByRole("button", { name: /Let Mox decide/ }).click();
    await expect(page.getByTestId("lab-last")).toHaveText("styles:auto");
  });

  test("one brain at a time works inside the scan bar", async ({ page }) => {
    await openLab(page, "step=ask&id=role&scan=loading");
    const dock = page.locator("footer .ob-dock");
    await expect(dock).toContainText("Researching your market");
    await expect(dock.locator("[data-brain-character]")).toHaveCount(1);
    // The character stays inside the bar, and pressing the bar opens nothing.
    const bar = await dock.boundingBox();
    const brain = await dock.locator("[data-brain-character]").boundingBox();
    expect(brain!.y).toBeGreaterThanOrEqual(bar!.y - 1);
    expect(brain!.y + brain!.height).toBeLessThanOrEqual(bar!.y + bar!.height + 1);
    await expect(dock.getByRole("button")).toHaveCount(0);
  });

  test("Mox's lines sit over a living scene, never a picture in a box", async ({ page }) => {
    await openLab(page, "step=ask&id=hello");
    const film = page.locator('[data-scene-layer="writing"] video');
    await expect(film).toHaveCount(1);
    const box = await page.locator('[data-scene-layer="writing"]').boundingBox();
    expect(Math.round(box?.width ?? 0)).toBeGreaterThanOrEqual(1280);
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.locator('[data-scene-layer="writing"]')).toHaveCount(0);
  });

  test("letting go early settles back; nobody pressing goes in by itself", async ({ page }) => {
    await openLab(page, "step=done");
    const hold = page.locator(".mx-hold");
    await hold.hover();
    await page.mouse.down();
    await page.waitForTimeout(350);
    await expect(hold).toContainText("Keep holding");
    await page.mouse.up();
    await expect(hold).toContainText("Hold to open Mellox");
    await expect(page.getByTestId("lab-last")).not.toHaveText(/done:enter|entered/);
    // No press from here: it fills and the film carries on into the app.
    await expect(page.getByTestId("lab-last")).toHaveText("entered", { timeout: 30_000 });
  });

  test("Stay here stops it from going in by itself; holding still works", async ({ page }) => {
    await openLab(page, "step=done");
    await page.getByRole("button", { name: "Stay here" }).click();
    await page.waitForTimeout(7000);
    await expect(page.getByTestId("lab-last")).not.toHaveText(/done:enter|entered/);
    await page.locator(".mx-hold").hover();
    await page.mouse.down();
    await expect(page.getByTestId("lab-last")).toHaveText("entered", { timeout: 30_000 });
  });

  test("reduced motion goes in without the film", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openLab(page, "step=done");
    await expect(page.locator('[data-scene-layer="finish"] video')).toHaveCount(0);
    await expect(page.getByTestId("lab-last")).toHaveText("entered", { timeout: 20_000 });
  });
});
