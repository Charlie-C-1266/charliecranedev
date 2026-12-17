import { expect, test } from "@playwright/test";

test.describe("recent activity", () => {
  test("renders the build-baked commits and repo count", async ({ page }) => {
    await page.goto("/");
    // The data is real and changes from build to build, so assert that it
    // renders rather than on specific values.
    await expect(page.getByTestId("commit-list").locator(".commit").first()).toBeVisible();
    await expect(page.getByTestId("activity-headline")).toContainText("public repos");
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
    const section = page.getByTestId("section-activity");
    const grid = section.getByTestId("contribution-grid");
    // Invariant (holds in both states, so the test survives a tokenless bake):
    // the grid reflects the REAL baked calendar. Without one it is absent;
    // with one it is 53 Sunday-first columns of 7, and every real day carries
    // an ISO date.
    if ((await grid.count()) === 0) {
      await expect(section.getByTestId("contribution-status")).toHaveCount(0);
      return;
    }
    await expect(grid).toHaveAttribute("role", "img");
    await expect(grid.locator(".cal__day")).toHaveCount(53 * 7);
    await expect(grid.locator("[data-date]").first()).toHaveAttribute("data-date", /^\d{4}-\d{2}-\d{2}$/);
  });
});
