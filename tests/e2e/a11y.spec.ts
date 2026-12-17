import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { FIXTURE_INDEX_URL, FIXTURE_POST_URL, serveBlogFixture } from "./blog-fixture";

/** WCAG 2.0/2.1 A + AA — the levels a public site is reasonably held to. */
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** Run axe on the page as it stands and fail with the offending rules and nodes. */
async function expectNoViolations(page: Page, where: string): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  const summary = violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
  expect(summary, `axe violations on the ${where}`).toEqual([]);
}

test.describe("accessibility basics", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  for (const theme of ["light", "dark"] as const) {
    test(`the homepage has no axe-detectable WCAG A/AA violations in the ${theme} theme`, async ({ page }) => {
      // Every rule runs, colour contrast included: the §3 tokens pass 4.5:1 in both themes.
      await page.evaluate((value) => localStorage.setItem("theme", value), theme);
      await page.reload();
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      await expect(page.getByTestId("commit-list").locator("a.commit").first()).toBeVisible();
      await expectNoViolations(page, `homepage, ${theme} theme`);
    });

    test(`a blog post has no axe-detectable violations in the ${theme} theme`, async ({ page }) => {
      // No post is published, so this is the test-only fixture rendered by the real pipeline.
      await serveBlogFixture(page);
      await page.evaluate((value) => localStorage.setItem("theme", value), theme);
      await page.goto(FIXTURE_POST_URL);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      await expectNoViolations(page, `blog post, ${theme} theme`);
    });
  }

  test("the blog index has no axe-detectable violations, empty or listing a post", async ({ page }) => {
    await page.goto("/blog");
    await expectNoViolations(page, "blog index (empty)");
    await serveBlogFixture(page);
    await page.goto(FIXTURE_INDEX_URL);
    await expect(page.locator(".post-list__item")).toHaveCount(1);
    await expectNoViolations(page, "blog index (one post)");
  });

  test("the open mobile menu has no axe-detectable violations", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.reload();
    const menu = page.getByTestId("menu-button");
    await menu.click();
    await expect(menu).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator(".site-nav")).toBeVisible();
    await expectNoViolations(page, "mobile menu open");
  });

  test("content links are named by their visible text (WCAG 2.5.3)", async ({ page }) => {
    // Label in Name, checked directly rather than via axe (whose rule was
    // experimental before 4.14): an aria-label that drops visible text, such as
    // a post's blurb, or text that runs together
    // without spaces fails here.
    // The homepage has commit rows but, with nothing published, no post rows,
    // so the post rows are checked on the fixture blog index.
    const expectNamedByText = async (selector: string): Promise<void> => {
      const links = page.locator(selector);
      await expect(links.first()).toBeVisible();
      for (const link of await links.all()) {
        const visible = (await link.innerText()).replace(/\s+/g, " ").trim();
        await expect(link).toHaveAccessibleName(visible);
      }
    };
    await expectNamedByText(".commit");
    await serveBlogFixture(page);
    await page.goto(FIXTURE_INDEX_URL);
    await expectNamedByText(".post-list__item");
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
