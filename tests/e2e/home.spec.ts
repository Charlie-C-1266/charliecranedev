import { expect, test } from "@playwright/test";

test.describe("homepage", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("renders the hero eyebrow and headline", async ({ page }) => {
    const h1 = page.locator("h1.hero__title");
    await expect(h1).toBeVisible();
    await expect(h1).toHaveText("I write tests that run themselves.");
    await expect(page.locator(".hero__kicker")).toContainText("Senior Test Engineer");
  });

  test("renders every section top to bottom", async ({ page }) => {
    await expect(page.locator("header.site-header")).toBeVisible();
    await expect(page.locator("#top.hero")).toBeVisible();
    await expect(page.locator("#about.section")).toBeVisible();
    await expect(page.locator("#tools")).toBeVisible();
    await expect(page.locator("#activity")).toBeVisible();
    await expect(page.locator("#writing")).toBeVisible();
    await expect(page.locator("footer#contact")).toBeVisible();
  });

  test("bakes the SEO title + description into the served head from config", async ({ page }) => {
    // Proves the __SEO_*__ placeholders were replaced at build with the real
    // config values — the head is no longer a second hard-coded copy.
    await expect(page).toHaveTitle("Charlie Crane");
    await expect(page.locator('head > meta[name="description"]')).toHaveAttribute(
      "content",
      /^Charlie Crane — Bristol-based senior test engineer\./,
    );
  });

  test("exposes canonical, Open Graph and Twitter card metadata", async ({ page }) => {
    await expect(page.locator('head > link[rel="canonical"]')).toHaveAttribute("href", "https://charliecrane.dev/");
    await expect(page.locator('head > meta[property="og:title"]')).toHaveAttribute("content", "Charlie Crane");
    await expect(page.locator('head > meta[property="og:image"]')).toHaveAttribute(
      "content",
      "https://charliecrane.dev/og.png",
    );
    await expect(page.locator('head > meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
  });

  test("ships JSON-LD structured data (Person + WebSite)", async ({ page }) => {
    const ld = await page.locator('head > script[type="application/ld+json"]').textContent();
    const graph = JSON.parse(ld ?? "{}")["@graph"];
    const types = graph.map((node) => node["@type"]);
    expect(types).toEqual(expect.arrayContaining(["Person", "WebSite"]));
    const person = graph.find((node) => node["@type"] === "Person");
    expect(person.name).toBe("Charlie Crane");
    expect(person.url).toBe("https://charliecrane.dev/");
  });

  test("self-hosts the fonts (no Google Fonts) and loads Geist and Geist Mono", async ({ page }) => {
    await expect(page.locator('head link[href*="fonts.googleapis.com"]')).toHaveCount(0);
    await expect(page.locator('head link[href*="fonts.gstatic.com"]')).toHaveCount(0);
    const loaded = await page.evaluate(async () => {
      await document.fonts.ready;
      return [document.fonts.check('600 16px "Geist"'), document.fonts.check('500 13px "Geist Mono"')];
    });
    expect(loaded).toEqual([true, true]);
  });

  test("serves the SEO sidecar files and brand assets", async ({ page }) => {
    for (const path of [
      "/robots.txt",
      "/sitemap.xml",
      "/site.webmanifest",
      "/favicon.svg",
      "/favicon.ico",
      "/og.png",
      "/apple-touch-icon.png",
    ]) {
      const response = await page.request.get(path);
      expect(response.status(), path).toBe(200);
    }
  });

  test("has working section anchor links in the nav", async ({ page }) => {
    await expect(page.locator(".site-nav__link", { hasText: "Tools" })).toHaveAttribute("href", "#tools");
    await expect(page.locator(".site-nav__link", { hasText: "Activity" })).toHaveAttribute("href", "#activity");
    await expect(page.locator(".site-nav__link", { hasText: "Writing" })).toHaveAttribute("href", "#writing");
  });

  test("lists nav links in the order their sections appear on the page", async ({ page }) => {
    const positions = await page.locator(".site-nav__link").evaluateAll((links) =>
      links.map((link) => {
        const target = document.querySelector(link.getAttribute("href") ?? "");
        return target ? target.getBoundingClientRect().top + window.scrollY : Number.NaN;
      }),
    );
    expect(positions.length).toBeGreaterThan(0);
    for (const top of positions) {
      expect(Number.isNaN(top)).toBe(false);
    }
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });

  test("does not show a build status in the header", async ({ page }) => {
    await expect(page.locator("header.site-header")).not.toContainText("build");
  });

  test("footer exposes a mailto contact", async ({ page }) => {
    await expect(page.locator(".site-footer__email")).toHaveAttribute("href", "mailto:hello@charliecrane.dev");
  });

  test("writing section lists published posts", async ({ page }) => {
    // Posts are generated from content/blog/*.md; at least the sample post ships.
    await expect(page.locator("#writing a.post").first()).toBeVisible();
    await expect(page.locator("#writing .writing__soon")).toHaveCount(0);
  });

  test("footer links to the portfolio in a new tab", async ({ page }) => {
    const portfolio = page.locator(".site-footer__link", { hasText: "Portfolio" });
    await expect(portfolio).toHaveAttribute("href", "https://charlie-c-1266.github.io/my-portfolio/");
    await expect(portfolio).toHaveAttribute("target", "_blank");
    await expect(portfolio).toHaveAttribute("rel", "noopener noreferrer");
  });
});

test.describe("header and footer", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("the wordmark links to the top and the pill to the email", async ({ page }) => {
    await expect(page.locator(".wordmark")).toHaveAttribute("href", "#top");
    await expect(page.locator(".wordmark")).toHaveText("charliecrane.dev_");
    await expect(page.locator(".cta-pill")).toHaveAttribute("href", "mailto:hello@charliecrane.dev");
  });

  test("the footer credits the current year", async ({ page }) => {
    await expect(page.locator(".site-footer__credit")).toHaveText(
      `© ${new Date().getFullYear()} Charlie Crane · Bristol`,
    );
  });

  test("the activity section has no terminal window frame", async ({ page }) => {
    await expect(page.locator("#activity")).not.toContainText("charlie@testing");
  });
});
