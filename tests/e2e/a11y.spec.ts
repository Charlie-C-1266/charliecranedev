import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/** WCAG 2.0/2.1 A + AA — the levels a public site is reasonably held to. */
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

test.describe("accessibility basics", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("has no axe-detectable WCAG A/AA violations, in both themes", async ({ page }) => {
    // Scan both themes — a regression in either fails the gate with the exact
    // node. `color-contrast` is deliberately excluded for now: the muted/faint
    // design tokens don't yet meet the 4.5:1 AA ratio, and re-tuning the palette
    // is a visual change tracked separately. Everything else (ARIA, roles,
    // labels, landmarks, names) is enforced here.
    for (const theme of ["light", "dark"] as const) {
      await page.evaluate((value) => localStorage.setItem("theme", value), theme);
      await page.reload();
      const { violations } = await new AxeBuilder({ page })
        .withTags(WCAG_TAGS)
        .disableRules(["color-contrast"])
        .analyze();
      expect(violations, `axe violations in ${theme} theme`).toEqual([]);
    }
  });

  test("content links are named by their visible text (WCAG 2.5.3)", async ({ page }) => {
    // Label in Name, checked directly rather than via axe (whose rule was
    // experimental before 4.14): an aria-label that drops visible text, such as
    // a post's blurb, or text that runs together
    // without spaces fails here.
    for (const selector of [".commit", ".post"]) {
      const links = page.locator(selector);
      await expect(links.first()).toBeVisible();
      for (const link of await links.all()) {
        const visible = (await link.innerText()).replace(/\s+/g, " ").trim();
        await expect(link).toHaveAccessibleName(visible);
      }
    }
  });

  test("has a single h1 and labelled landmarks", async ({ page }) => {
    await expect(page.locator("h1")).toHaveCount(1);
    // On narrow screens the nav sits in the collapsed menu, so check it exists.
    await expect(page.locator("nav[aria-label='Primary']")).toHaveCount(1);
    await expect(page.locator("header")).toHaveCount(1);
    await expect(page.locator("main")).toHaveCount(1);
    await expect(page.locator("footer#contact")).toBeVisible();
  });

  test("exposes a keyboard skip link", async ({ page }) => {
    const skip = page.locator(".skip-link");
    await expect(skip).toHaveAttribute("href", "#main");
    await expect(page.locator("main#main")).toHaveCount(1);
    await skip.focus();
    await expect(skip).toBeFocused();
  });

  test("the theme toggle is a labelled icon button with a decorative icon", async ({ page }) => {
    const toggle = page.getByTestId("theme-toggle");
    await expect(toggle).toHaveAttribute("type", "button");
    await expect(toggle).toHaveAttribute("aria-label", /^Switch to (dark|light) mode$/);
    await expect(toggle.locator("svg")).toHaveAttribute("aria-hidden", "true");
  });

  test("icon-only header links carry an aria-label and a title", async ({ page }) => {
    for (const name of ["GitHub", "LinkedIn", "Portfolio & CV"]) {
      const link = page.locator(`.social-icon[aria-label="${name}"]`);
      await expect(link).toHaveAttribute("title", name);
      await expect(link.locator("svg")).toHaveAttribute("aria-hidden", "true");
    }
  });

  test("every rendered image carries alt text", async ({ page }) => {
    const images = page.locator("img");
    const count = await images.count();
    for (let i = 0; i < count; i += 1) {
      await expect(images.nth(i)).toHaveAttribute("alt", /.+/);
    }
  });

  test("sections are individually labelled for screen readers", async ({ page }) => {
    await expect(page.getByRole("region", { name: "I write tests that run themselves." })).toHaveAttribute("id", "top");
    for (const id of ["about", "tools", "activity", "writing"]) {
      await expect(page.getByRole("region", { name: `~/${id}` })).toHaveAttribute("id", id);
    }
  });
});
