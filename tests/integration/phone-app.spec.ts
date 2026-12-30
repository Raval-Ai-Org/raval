import { devices, expect, test } from "@playwright/test";

/**
 * What changes when Mellox runs inside the phone app (mobile/, ADR-0054),
 * with the Android shell replaced by a stand-in: sign-in, Back, saving files,
 * and that nothing leads to prices. No sign-in needed.
 */

const PHONE = devices["Pixel 7"];
const APP_AGENT = `${PHONE.userAgent} MelloxApp/1`;

test.use({ viewport: PHONE.viewport, userAgent: APP_AGENT, hasTouch: true, isMobile: true });

test.beforeEach(async ({ page }) => {
  // Nobody is signed in here, so this is all these would answer. Building them
  // (the whole server) takes a dev server minutes and gigabytes.
  await page.route(/\/api\/(rpc|billing)\//, (route) =>
    route.fulfill({ status: 401, json: { error: "Unauthorized" } }),
  );
  // Next's own development badge sits on the message box's plus button.
  await page.addInitScript(() => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync("nextjs-portal { display: none !important; }");
    document.adoptedStyleSheets = [sheet];
  });
  await page.addInitScript(() => {
    const calls: Array<[string, unknown]> = [];
    const answer = (name: string, value: unknown) => async (args: unknown) => {
      calls.push([name, args]);
      return value;
    };
    Object.assign(window, {
      __calls: calls,
      Capacitor: {
        Plugins: {
          Mellox: {
            openBrowser: answer("openBrowser", undefined),
            googleSignIn: answer("googleSignIn", { idToken: "not-a-real-token" }),
            saveStart: answer("saveStart", { id: "f1" }),
            saveChunk: answer("saveChunk", undefined),
            saveEnd: answer("saveEnd", undefined),
          },
        },
      },
    });
  });
});

const calls = (page: import("@playwright/test").Page) =>
  page.evaluate(() => (window as unknown as { __calls: Array<[string, unknown]> }).__calls);

test("Home is one calm screen with a one-line message box", async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto("/home-lab", { waitUntil: "domcontentloaded", timeout: 180_000 });
  await expect(page.locator("[data-phone-home]")).toBeVisible({ timeout: 60_000 });
  // The places live in the menu, as in other chat apps: no bar of tabs.
  await expect(page.locator("[data-tab-bar]")).toHaveCount(0);
  const size = page.viewportSize()!;
  const at = async (selector: string) => (await page.locator(selector).first().boundingBox())!;
  const box = await at("[data-phone].mx-composer");
  expect(box.height).toBeLessThanOrEqual(60);
  expect(Math.abs(box.x - (size.width - box.x - box.width))).toBeLessThan(2);
  expect(box.y + box.height).toBeLessThanOrEqual(size.height);
  // Nothing sits on the message box, and nothing on Home needs scrolling.
  const home = await at("[data-phone-home]");
  expect(home.y + home.height).toBeLessThanOrEqual(box.y + 1);
  // The brand is centred, clear of the buttons beside it.
  const brand = await at("[data-brand-button]");
  expect(Math.abs(brand.x + brand.width / 2 - size.width / 2)).toBeLessThan(3);
  for (const button of await page.locator("[data-bar-button]").all()) {
    const b = (await button.boundingBox())!;
    expect(b.x + b.width <= brand.x || b.x >= brand.x + brand.width).toBe(true);
    expect(b.height).toBeGreaterThanOrEqual(44);
  }
});

test("posts that wait are approved right on Home", async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto("/home-lab?scene=waiting", { waitUntil: "domcontentloaded", timeout: 180_000 });
  const cards = page.locator("[data-approval]");
  await expect(cards).toHaveCount(3, { timeout: 60_000 });
  const count = page.locator("[data-approvals-count]");
  await expect(count).toHaveText("3");
  // The menu button is only there once the page is live; a press before that is lost.
  await expect(page.getByRole("button", { name: "Open menu" })).toBeVisible({ timeout: 60_000 });
  // Approve and Skip are on screen without scrolling, and easy to press.
  for (const name of ["Approve", "Skip", "Edit"]) {
    const box = (await cards.first().getByRole("button", { name, exact: true }).boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.y + box.height).toBeLessThan(page.viewportSize()!.height);
  }
  const first = await cards.first().getAttribute("aria-label");
  await cards.first().getByRole("button", { name: "Approve" }).click();
  await expect(count).toHaveText("2");
  expect(await cards.first().getAttribute("aria-label")).not.toBe(first);
  await cards.first().getByRole("button", { name: "Skip" }).click();
  await cards.first().getByRole("button", { name: "Approve" }).click();
  // Nothing left: Home is the calm greeting with its chips again.
  await expect(page.locator("[data-approvals]")).toHaveCount(0);
  await expect(page.getByRole("group", { name: "Create" })).toBeVisible();
});

test("someone who can only look has no Approve button", async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto("/home-lab?scene=waiting-viewer", {
    waitUntil: "domcontentloaded",
    timeout: 180_000,
  });
  await expect(page.locator("[data-approval]")).toHaveCount(3, { timeout: 60_000 });
  await expect(page.getByRole("button", { name: "Approve" })).toHaveCount(0);
});

test("the plus opens a sheet with even tiles, and Back closes it", async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto("/home-lab", { waitUntil: "domcontentloaded", timeout: 180_000 });
  await page.getByRole("button", { name: "Add or create" }).click({ timeout: 60_000 });
  const sheet = page.locator("[data-phone-sheet]");
  await expect(sheet).toBeVisible();
  // Every tile is the same size, with the same space above and below its words.
  const gaps = await sheet
    .getByRole("button", { name: /^(Photos|Camera|Files)$/ })
    .evaluateAll((tiles) =>
      tiles.map((tile) => {
        const box = tile.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(tile);
        const icon = tile.querySelector("svg")!.getBoundingClientRect();
        const words = range.getBoundingClientRect();
        return { height: box.height, above: icon.top - box.top, below: box.bottom - words.bottom };
      }),
    );
  expect(gaps).toHaveLength(3);
  for (const gap of gaps) {
    expect(gap.height).toBe(gaps[0].height);
    expect(gap.above).toBeGreaterThanOrEqual(12);
    expect(Math.abs(gap.above - gap.below)).toBeLessThan(5);
  }
  expect(await page.evaluate(() => window.__melloxBack?.())).toBe(true);
  await expect(sheet).toBeHidden();
});

test("the website and its prices never open in the app", async ({ page }) => {
  test.setTimeout(240_000); // a dev server builds each page on first sight
  for (const path of ["/", "/pricing", "/blog"]) {
    await page.goto(path, { waitUntil: "domcontentloaded", timeout: 120_000 });
    await expect(page).toHaveURL(/\/login$/);
  }
});

/** Pretends the person left the app for ten minutes and came back. */
async function comeBack(page: import("@playwright/test").Page) {
  await page.evaluate(() => {
    const now = Date.now;
    const hide = (hidden: boolean) => {
      Object.defineProperty(document, "hidden", { configurable: true, get: () => hidden });
      document.dispatchEvent(new Event("visibilitychange"));
    };
    hide(true);
    Date.now = () => now() + 10 * 60_000;
    hide(false);
    Date.now = now;
  });
}

test("a new version arrives by itself, never over a half-written message", async ({ page }) => {
  test.setTimeout(240_000);
  // Off in plain development: start the server with MELLOX_BUILD_ID=old.
  const { build } = await (await page.request.get("/api/mobile/version")).json();
  test.skip(!build, "MELLOX_BUILD_ID isn't set on this server");
  let live = build;
  await page.route("**/api/mobile/version", (route) => route.fulfill({ json: { build: live } }));
  await page.goto("/home-lab", { waitUntil: "domcontentloaded", timeout: 180_000 });
  const message = page.locator("[data-phone].mx-composer textarea").first();
  await expect(message).toBeVisible({ timeout: 60_000 });
  await page.evaluate(() => Object.assign(window, { __same: true }));
  const same = () => page.evaluate(() => "__same" in window);

  live = "newer";
  await message.fill("Half a message");
  await comeBack(page);
  await expect(page.getByText("Mellox has an update")).toBeVisible();
  expect(await same()).toBe(true);
  await expect(message).toHaveValue("Half a message");

  await message.fill("");
  await comeBack(page);
  await expect.poll(() => same().catch(() => true), { timeout: 60_000 }).toBe(false);
});

test("the Studio panel shows every piece whole at phone width", async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto("/studio-lab?scene=rail", { waitUntil: "domcontentloaded", timeout: 180_000 });
  // It opens on what is being made; the pieces are one tap away.
  await page
    .getByRole("tab", { name: /^Review/ })
    .first()
    .tap({ timeout: 60_000 });
  const wall = page.getByTestId("studio-wall").first();
  await expect(wall).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  // Read in one go: the list redraws as each file's real shape is measured.
  const fits = await wall
    .locator("img, video")
    .evaluateAll((all) =>
      all.filter((el) => el.clientWidth > 60).map((el) => getComputedStyle(el).objectFit),
    );
  expect(fits.length).toBeGreaterThan(2);
  expect(new Set(fits)).toEqual(new Set(["contain"]));
});

test("Studio opens from the top bar and the menu, and Back closes it", async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto("/home-lab", { waitUntil: "domcontentloaded", timeout: 180_000 });
  await expect(page.locator("[data-phone-home]")).toBeVisible({ timeout: 60_000 });
  const studio = page.getByRole("dialog", { name: "Studio" });

  await page.getByRole("button", { name: "Open Studio" }).tap();
  await expect(studio.getByRole("button", { name: "Create something new" })).toBeVisible();
  // A screen of its own: it covers everything, and nothing scrolls sideways.
  await expect.poll(async () => (await studio.boundingBox())?.x).toBe(0);
  expect((await studio.boundingBox())!.width).toBe(page.viewportSize()!.width);
  await page.evaluate(() => window.__melloxBack?.());
  await expect(studio).toHaveCount(0);

  await page.getByRole("button", { name: "Open menu" }).tap();
  await page.getByRole("button", { name: "Studio", exact: true }).tap();
  await expect(studio).toBeVisible();
  await studio.getByRole("button", { name: "Close Studio" }).tap();
  await expect(studio).toHaveCount(0);
});

test("Google sign-in uses the phone's own picker", async ({ page }) => {
  test.setTimeout(180_000);
  await page.route("**/api/auth/google/config", (route) =>
    route.fulfill({ json: { clientId: "123-abc.apps.googleusercontent.com" } }),
  );
  await page.goto("/login", { waitUntil: "domcontentloaded", timeout: 120_000 });
  const button = page.getByRole("button", { name: "Continue with Google" });
  await expect(button).toBeEnabled({ timeout: 60_000 });
  await button.click();
  await expect
    .poll(async () => (await calls(page)).map(([name]) => name))
    .toContain("googleSignIn");
  const [, args] = (await calls(page)).find(([name]) => name === "googleSignIn")!;
  // Google gets the hash; Supabase checks it against the secret half.
  expect(args).toMatchObject({ nonce: expect.stringMatching(/^[0-9a-f]{64}$/) });
});

test("Back closes what is open, and downloads go to the phone", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("/tour-lab", { waitUntil: "domcontentloaded", timeout: 120_000 });
  await expect(page.getByRole("dialog")).toBeVisible({ timeout: 120_000 });
  const back = () => page.evaluate(() => window.__melloxBack?.());
  await expect.poll(back).toBe(true);
  await expect(page.getByRole("dialog")).toBeHidden();
  expect(await back()).toBe(false);

  await page.evaluate(() => {
    // Exactly what DownloadAssetButton does, freeing the link straight away.
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(["hello"], { type: "text/plain" }));
    link.download = "post.txt";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(link.href);
  });
  await expect(page.getByText("Saved to your phone")).toBeVisible();
  expect(await calls(page)).toEqual([
    ["saveStart", { name: "post.txt", mime: "text/plain" }],
    ["saveChunk", { id: "f1", data: Buffer.from("hello").toString("base64") }],
    ["saveEnd", { id: "f1" }],
  ]);

  // A new window never replaces the screen: it is the phone's browser, or nothing.
  await page.evaluate(() => {
    window.open("about:blank", "_blank");
    window.open("https://www.canva.com/design/x", "_blank");
  });
  await expect(page).toHaveURL(/\/tour-lab$/);
  expect((await calls(page)).at(-1)).toEqual([
    "openBrowser",
    { url: "https://www.canva.com/design/x" },
  ]);
});

for (const [phone, agent] of [
  ["android", APP_AGENT],
  ["ios", `${devices["iPhone 15"].userAgent} MelloxApp/1`],
] as const) {
  test.describe(`${phone} style`, () => {
    test.use({ userAgent: agent });

    test("a big window is a screen with Back on the left", async ({ page }) => {
      test.setTimeout(180_000);
      await page.goto("/layout-lab?scene=brain", {
        waitUntil: "domcontentloaded",
        timeout: 120_000,
      });
      await expect(page.locator("html")).toHaveAttribute("data-app", phone);
      const window = page.getByRole("dialog");
      const back = window.getByRole("button", { name: "Close dialog" });
      await expect(back).toBeVisible({ timeout: 120_000 });
      await expect(window.getByRole("button", { name: /Maximize/ })).toHaveCount(0);
      const size = page.viewportSize()!;
      await expect
        .poll(async () => (await window.boundingBox())?.width)
        .toBeGreaterThanOrEqual(size.width - 1);
      expect((await back.boundingBox())!.x).toBeLessThan(24);
      await back.click();
      await expect(window).toBeHidden();
    });
  });
}

test.describe("iPhone habits", () => {
  test.use({ userAgent: `${devices["iPhone 15"].userAgent} MelloxApp/1` });

  test("the title sits in the middle, whatever is beside it", async ({ page }) => {
    await page.goto("/layout-lab?scene=brain", { timeout: 120_000 });
    const title = page.locator("[data-window-title]");
    await expect(title).toBeVisible({ timeout: 120_000 });
    await expect
      .poll(async () => {
        const box = (await title.boundingBox())!;
        return Math.abs(box.x + box.width / 2 - page.viewportSize()!.width / 2);
      })
      .toBeLessThan(2);
  });

  test("a sheet dims the strips by the clock and the home bar too", async ({ page }) => {
    await page.addInitScript(() => {
      const bars: unknown[] = [];
      Object.assign(window, {
        bars,
        Capacitor: { Plugins: { Mellox: { setBars: async (o: unknown) => void bars.push(o) } } },
      });
    });
    await page.goto("/home-lab", { timeout: 120_000 });
    const last = () => page.evaluate(() => (window as unknown as { bars: unknown[] }).bars.at(-1));
    await expect.poll(last, { timeout: 60_000 }).toEqual({ dark: false });
    await page.locator(".mx-composer__line button").first().click();
    // Black at 40% over the white page, and the sheet's own grey at the bottom.
    await expect.poll(last).toEqual({ dark: false, top: "#999999", bottom: "#f2f2f7" });
    await page.keyboard.press("Escape");
    await expect.poll(last).toEqual({ dark: false });
  });
});

test.describe("in the phone's browser", () => {
  test.use({ userAgent: PHONE.userAgent });

  test("a sign-in that came back here points to the app", async ({ page }) => {
    await page.goto("/api/integrations/meta/callback?state=s&code=c", { timeout: 120_000 });
    await expect(page.getByRole("link", { name: "Open Mellox" })).toHaveAttribute(
      "href",
      /^intent:\/\/.*\/api\/integrations\/meta\/callback\?state=s&code=c#Intent;scheme=https;package=ai\.mellox\.app;end$/,
    );
  });

  test("a narrow window wears the phone look, a wide one never does", async ({ page }) => {
    test.setTimeout(240_000);
    await page.goto("/home-lab", { waitUntil: "domcontentloaded", timeout: 180_000 });
    const html = page.locator("html");
    const phoneHome = page.locator("[data-phone-home]");
    await expect(phoneHome).toBeVisible({ timeout: 60_000 });
    await expect(html).toHaveAttribute("data-app", "android");
    // A browser is not the app: it keeps its own scrolling and shows prices.
    await expect(html).not.toHaveAttribute("data-shell");
    await page.getByRole("textbox").first().fill("Half a thought");
    for (const width of [768, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await expect(phoneHome).toHaveCount(0);
      await expect(html).not.toHaveAttribute("data-app");
    }
    await page.setViewportSize({ width: 767, height: 800 });
    await expect(phoneHome).toBeVisible();
    // Turning the phone or dragging the window never loses what was typed.
    await expect(page.getByRole("textbox").first()).toHaveValue("Half a thought");
  });

  test("plans and prices still show", async ({ page }) => {
    test.setTimeout(240_000);
    await page.goto("/checkout-lab", { waitUntil: "domcontentloaded", timeout: 180_000 });
    await expect(page.getByText(/\$\d+/).first()).toBeVisible({ timeout: 60_000 });
  });

  test("the website opens as before", async ({ page }) => {
    await page.goto("/pricing", { waitUntil: "domcontentloaded", timeout: 120_000 });
    await expect(page).toHaveURL(/\/pricing$/);
  });
});
