import { expect, test } from "@playwright/test";

test.describe("responsive layout", () => {
  test("never scrolls horizontally", async ({ page }) => {
    await page.goto("/");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("shortens the hero eyebrow on narrow viewports", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/");
    await expect(page.locator(".hero__eyebrow--short")).toHaveText("Senior Test Engineer · Bristol, UK");
    await expect(page.locator(".hero__eyebrow--short")).toBeVisible();
    await expect(page.locator(".hero__eyebrow--long")).toBeHidden();
  });

  test("shows the full hero eyebrow on wide viewports", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await expect(page.locator(".hero__eyebrow--long")).toBeVisible();
    await expect(page.locator(".hero__eyebrow--short")).toBeHidden();
  });
});

test.describe("mobile header", () => {
  test.use({ viewport: { width: 360, height: 800 } });

  test("shows the wordmark, icons and menu, with no horizontal scroll", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".wordmark")).toBeVisible();
    await expect(page.locator(".social-icon")).toHaveCount(3);
    await expect(page.locator(".site-nav")).toBeHidden();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("the menu reveals the nav and theme toggle, and closes on a link", async ({ page }) => {
    await page.goto("/");
    const menu = page.getByTestId("menu-button");
    await expect(menu).toHaveAttribute("aria-controls", "site-nav");
    await menu.click();
    await expect(menu).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator(".site-nav")).toBeVisible();
    await expect(page.getByTestId("theme-toggle")).toBeVisible();

    await page.locator(".site-nav__link", { hasText: "Writing" }).click();
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await expect(page).toHaveURL(/#writing$/);
  });

  test("every header target is at least 44px", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("menu-button").click();
    const sizes = await page
      .locator(".site-header a:visible, .site-header button:visible")
      .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect()).map((r) => [r.width, r.height]));
    for (const [w, h] of sizes) {
      expect(h).toBeGreaterThanOrEqual(44);
      expect(w).toBeGreaterThanOrEqual(44);
    }
  });
});
