import { expect, type Page, test } from "@playwright/test";

/** On narrow screens the toggle lives in the menu; open it first. */
async function themeToggle(page: Page) {
  const menu = page.getByTestId("menu-button");
  if (await menu.isVisible()) {
    await menu.click();
    await expect(menu).toHaveAttribute("aria-expanded", "true");
  }
  return page.getByTestId("theme-toggle");
}

test.describe("theme toggle", () => {
  test("defaults to light and toggles to dark, with the icon and label following", async ({ page }) => {
    await page.goto("/");
    const html = page.locator("html");
    const toggle = await themeToggle(page);

    await expect(html).toHaveAttribute("data-theme", "light");
    await expect(toggle).toHaveAttribute("aria-label", "Switch to dark mode");
    await expect(toggle.locator("svg.icon--moon")).toHaveCount(1);
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#F7F3E8");

    await toggle.click();
    await expect(html).toHaveAttribute("data-theme", "dark");
    await expect(toggle).toHaveAttribute("aria-label", "Switch to light mode");
    await expect(toggle.locator("svg.icon--sun")).toHaveCount(1);
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#111110");
  });

  test("persists the choice across a reload under the 'theme' key", async ({ page }) => {
    await page.goto("/");
    await (await themeToggle(page)).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe("dark");

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.getByTestId("theme-toggle")).toHaveAttribute("aria-label", "Switch to light mode");
  });

  test("migrates a choice saved under the legacy 'tc-theme' key", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => {
      localStorage.removeItem("theme");
      localStorage.setItem("tc-theme", "dark");
    });
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    expect(await page.evaluate(() => [localStorage.getItem("theme"), localStorage.getItem("tc-theme")])).toEqual([
      "dark",
      null,
    ]);
  });
});

test.describe("theme with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("switches instantly", async ({ page }) => {
    await page.goto("/");
    await (await themeToggle(page)).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });
});

test.describe("theme with dark OS preference", () => {
  test.use({ colorScheme: "dark" });

  test("starts in dark mode when the system prefers dark", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#111110");
  });
});
