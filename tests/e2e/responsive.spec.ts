import { expect, test } from "@playwright/test";
import { openMenuIfMobile } from "./helpers";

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

  test("has no horizontal page scroll at 360px; only the calendar scrolls, inside its box", async ({ page }) => {
    await page.goto("/");
    const page360 = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(page360.scrollWidth).toBeLessThanOrEqual(page360.clientWidth);

    const grid = page.getByTestId("contribution-grid");
    test.skip((await grid.count()) === 0, "tokenless bake: no calendar");
    const wrapper = page.locator(".cal-scroll");
    const box = await wrapper.evaluate((node) => ({
      overflowX: getComputedStyle(node).overflowX,
      scrollWidth: node.scrollWidth,
      clientWidth: node.clientWidth,
      scrollLeft: node.scrollLeft,
    }));
    expect(box.overflowX).toBe("auto");
    expect(box.scrollWidth).toBeGreaterThan(box.clientWidth);
    // It opens on the newest weeks.
    expect(box.scrollLeft).toBeGreaterThan(0);
  });
});

test.describe("touch targets", () => {
  test("every interactive control is at least 44px tall", async ({ page }) => {
    await page.goto("/");
    await openMenuIfMobile(page);
    const selector = [
      ".site-header a:visible",
      ".site-header button:visible",
      '[data-testid="repo-filter"] button',
      ".site-footer a",
    ].join(", ");
    const sizes = await page.locator(selector).evaluateAll((nodes) =>
      nodes.map((node) => {
        const rect = node.getBoundingClientRect();
        return { name: node.textContent?.trim() || node.getAttribute("aria-label"), height: rect.height };
      }),
    );
    expect(sizes.length).toBeGreaterThan(10);
    for (const { name, height } of sizes) {
      expect(height, String(name)).toBeGreaterThanOrEqual(44);
    }
  });

  test("header icons, the toggle and the menu button are 44px squares", async ({ page }) => {
    await page.goto("/");
    await openMenuIfMobile(page);
    const sizes = await page
      .locator(".site-header .icon-button:visible")
      .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect()).map((r) => [r.width, r.height]));
    expect(sizes.length).toBeGreaterThanOrEqual(4);
    for (const [w, h] of sizes) {
      expect(w).toBeGreaterThanOrEqual(44);
      expect(h).toBeGreaterThanOrEqual(44);
    }
  });
});
