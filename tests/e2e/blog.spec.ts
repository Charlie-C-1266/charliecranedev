import { expect, test } from "@playwright/test";
import { FIXTURE_INDEX_URL, FIXTURE_POST_URL, FIXTURE_TITLE, serveBlogFixture } from "./blog-fixture";

// No post is published right now: the homepage and /blog show their empty
// states, and the unpublished posts are not served. The post page and index
// templates are still exercised in a real browser through a test-only fixture
// post rendered by the same pipeline (see blog-fixture.ts).
test.describe("blog", () => {
  test("the homepage writing section shows its empty state", async ({ page }) => {
    await page.goto("/");
    const writing = page.locator("#writing");
    await expect(writing.locator("a.post")).toHaveCount(0);
    await expect(writing.locator(".writing__soon")).toContainText("coming soon");
  });

  test("the /blog index shows its empty state", async ({ page }) => {
    await page.goto("/blog");
    await expect(page.locator("h1.post__title")).toContainText("Writing");
    await expect(page.locator(".post-list__item")).toHaveCount(0);
    await expect(page.locator(".post-list__empty")).toBeVisible();
  });

  // (The caniaffordthat post's 404 is covered with the §1 removals in home.spec.)
  test("the unpublished hello-world post is not served", async ({ request }) => {
    const response = await request.get("/blog/hello-world");
    expect(response.status()).toBe(404);
  });

  test("the post template renders a post, with the theme boot script running", async ({ page }) => {
    await serveBlogFixture(page);
    await page.goto(FIXTURE_POST_URL);
    await expect(page.locator("h1.post__title")).toHaveText(FIXTURE_TITLE);
    await expect(page.locator(".post__article")).toContainText("real post template");
    await expect(page.locator(".post__article pre")).toHaveAttribute("tabindex", "0");
    // The inline boot script (allowed by the strict CSP) must have set the theme.
    await expect(page.locator("html")).toHaveAttribute("data-theme", /^(light|dark)$/);
  });

  test("the index template lists a post and links to it", async ({ page }) => {
    await serveBlogFixture(page);
    await page.goto(FIXTURE_INDEX_URL);
    const item = page.locator(".post-list__item", { hasText: FIXTURE_TITLE });
    await expect(item).toHaveCount(1);
    await item.click();
    await expect(page).toHaveURL(new RegExp(`${FIXTURE_POST_URL}$`));
    await expect(page.locator("h1.post__title")).toHaveText(FIXTURE_TITLE);
  });
});
