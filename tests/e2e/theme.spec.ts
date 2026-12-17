import { expect, test } from "@playwright/test";
import { themeToggle } from "./helpers";

const LIGHT = "#F7F3E8";
const DARK = "#111110";

test.describe("theme toggle", () => {
  test.use({ colorScheme: "light" });

  test("defaults to light and toggles to dark, with the icon and label following", async ({ page }) => {
    await page.goto("/");
    const html = page.locator("html");
    const toggle = await themeToggle(page);

    await expect(html).toHaveAttribute("data-theme", "light");
    await expect(toggle).toHaveAttribute("aria-label", "Switch to dark mode");
    await expect(toggle.locator("svg.icon--moon")).toHaveCount(1);
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", LIGHT);

    await toggle.click();
    await expect(html).toHaveAttribute("data-theme", "dark");
    await expect(toggle).toHaveAttribute("aria-label", "Switch to light mode");
    await expect(toggle.locator("svg.icon--sun")).toHaveCount(1);
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", DARK);
  });

  test("persists the choice across a reload under the 'theme' key", async ({ page }) => {
    await page.goto("/");
    await (await themeToggle(page)).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe("dark");

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.getByTestId("theme-toggle")).toHaveAttribute("aria-label", "Switch to light mode");
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", DARK);
  });

  test("toggles back to light, and that choice persists too", async ({ page }) => {
    await page.goto("/");
    const toggle = await themeToggle(page);
    await toggle.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await toggle.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(toggle).toHaveAttribute("aria-label", "Switch to dark mode");
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", LIGHT);
    expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe("light");

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  });

  test("applies a stored dark theme before main.js runs, so there's no flash", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("theme", "dark"));
    // Block the app bundle: only the inline boot script in <head> can set the theme.
    await page.route("**/dist/main.js", (route) => route.abort());
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", DARK);
    await expect(page.getByTestId("theme-toggle")).toHaveCount(0);
  });

  test("the attribute is already set when the DOM is parsed", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("theme", "dark");
      document.addEventListener("DOMContentLoaded", () => {
        (window as unknown as { themeAtDcl: string | null }).themeAtDcl =
          document.documentElement.getAttribute("data-theme");
      });
    });
    await page.goto("/");
    expect(await page.evaluate(() => (window as unknown as { themeAtDcl: string | null }).themeAtDcl)).toBe("dark");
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
  test.use({ reducedMotion: "reduce", colorScheme: "light" });

  test("switches instantly, with no view transition", async ({ page }) => {
    await page.goto("/");
    // Count view transitions: under reduced motion the toggle must not start one.
    await page.evaluate(() => {
      const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
      const original = doc.startViewTransition?.bind(doc);
      (window as unknown as { transitions: number }).transitions = 0;
      if (original) {
        doc.startViewTransition = (cb: () => void) => {
          (window as unknown as { transitions: number }).transitions += 1;
          return original(cb);
        };
      }
    });
    const toggle = await themeToggle(page);
    await toggle.click();
    // Synchronously applied: the attribute is already flipped when click() returns.
    expect(await page.locator("html").getAttribute("data-theme")).toBe("dark");
    await expect(toggle).toHaveAttribute("aria-label", "Switch to light mode");
    expect(await page.evaluate(() => (window as unknown as { transitions: number }).transitions)).toBe(0);
  });
});

test.describe("theme with light OS preference", () => {
  test.use({ colorScheme: "light" });

  test("starts in light mode when the system prefers light", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", LIGHT);
    await expect(page.getByTestId("theme-toggle")).toHaveAttribute("aria-label", "Switch to dark mode");
  });
});

test.describe("theme with dark OS preference", () => {
  test.use({ colorScheme: "dark" });

  test("starts in dark mode when the system prefers dark", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", DARK);
    await expect(page.getByTestId("theme-toggle")).toHaveAttribute("aria-label", "Switch to light mode");
  });
});
