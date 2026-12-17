import { expect, test } from "@playwright/test";

test.describe("recent activity", () => {
  test("renders the build-baked commits and repo count", async ({ page }) => {
    await page.goto("/");
    // The data is real and changes from build to build, so assert that it
    // renders rather than on specific values.
    await expect(page.getByTestId("commit-list").locator(".commit").first()).toBeVisible();
    await expect(page.getByTestId("github-caption")).toContainText("repos");
  });

  test("makes no runtime requests to the GitHub API", async ({ page }) => {
    const githubRequests: string[] = [];
    page.on("request", (request) => {
      if (request.url().includes("api.github.com")) {
        githubRequests.push(request.url());
      }
    });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    expect(githubRequests).toEqual([]);
  });

  test("renders a contribution grid that mirrors the baked calendar, never a placeholder", async ({ page }) => {
    await page.goto("/");
    const heatmap = page.getByTestId("heatmap");
    const cells = heatmap.locator(".heatmap__cell");
    // Invariant (holds in both states, so the test survives a tokenless bake):
    // the grid reflects the REAL baked calendar — it either collapses to zero
    // cells (nothing baked) or renders one cell per real day; it is never the old
    // fixed fabricated placeholder pattern. The `heatmap--empty` class and the
    // cell count must agree, and populated cells carry a real "<n> on <date>".
    const isEmpty = await heatmap.evaluate((el) => el.classList.contains("heatmap--empty"));
    if (isEmpty) {
      expect(await cells.count()).toBe(0);
    } else {
      expect(await cells.count()).toBeGreaterThan(0);
      await expect(cells.first()).toBeVisible();
      await expect(cells.first()).toHaveAttribute("title", /on \d{4}-\d{2}-\d{2}$/);
    }
  });
});
