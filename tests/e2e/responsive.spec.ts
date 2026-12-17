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
