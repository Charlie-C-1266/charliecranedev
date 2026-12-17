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
      if (new URL(request.url()).hostname === "api.github.com") {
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

const REPOS = ["PiLedger", "Testing_Template", "charliecranedev", "github-stats"];
const STATUS =
  /^(No contributions|[\d,]+ contributions?) · (Sun|Mon|Tue|Wed|Thu|Fri|Sat) \d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4}$/;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

test.describe("repo filter", () => {
  test("presses exactly one chip and filters the commit list to it", async ({ page }) => {
    await page.goto("/");
    const filter = page.getByTestId("repo-filter");
    const chips = filter.getByRole("button");
    const rows = page.getByTestId("commit-list").locator("a.commit");
    const pressed = filter.locator('[aria-pressed="true"]');

    await expect(chips).toHaveText(["All repos", ...REPOS]);
    await expect(pressed).toHaveCount(1);
    await expect(pressed).toHaveText("All repos");
    await expect(rows).toHaveCount(6);

    for (const repo of REPOS) {
      const chip = filter.locator(`button[data-repo="${repo}"]`);
      await chip.click();
      await expect(chip).toHaveAttribute("aria-pressed", "true");
      await expect(pressed).toHaveCount(1);
      const metas = await rows.locator(".commit__meta").allInnerTexts();
      expect(metas.length, repo).toBeGreaterThan(0);
      expect(metas.length, repo).toBeLessThanOrEqual(10);
      for (const meta of metas) {
        expect(meta.startsWith(`${repo} · `), meta).toBe(true);
      }
    }

    await filter.locator('button[data-repo=""]').click();
    await expect(pressed).toHaveText("All repos");
    await expect(rows).toHaveCount(6);
  });

  test("each commit row is one link with a 6-character SHA, a message and repo · age", async ({ page }) => {
    await page.goto("/");
    const first = page.getByTestId("commit-list").locator("a.commit").first();
    await expect(first).toHaveAttribute("href", /^https:\/\/github\.com\/Charlie-C-1266\/[^/]+\/commit\/[0-9a-f]{40}$/);
    await expect(first.locator(".commit__sha")).toHaveText(/^[0-9a-f]{6}$/);
    await expect(first.locator(".commit__msg")).not.toBeEmpty();
    await expect(first.locator(".commit__meta")).toHaveText(/^\S+ · .+$/);
  });
});

test.describe("contribution calendar status", () => {
  /** The status line a day should produce, from the date and count it carries. */
  function expectedStatus(date: string, count: number): string {
    const day = new Date(`${date}T00:00:00Z`);
    const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][day.getUTCDay()];
    const phrase =
      count === 0 ? "No contributions" : `${count.toLocaleString("en-GB")} contribution${count === 1 ? "" : "s"}`;
    return `${phrase} · ${weekday} ${day.getUTCDate()} ${MONTHS[day.getUTCMonth()]} ${day.getUTCFullYear()}`;
  }

  test("starts idle, then hovering a square shows its count and date", async ({ page }) => {
    await page.goto("/");
    const status = page.getByTestId("contribution-status");
    test.skip((await status.count()) === 0, "tokenless bake: no calendar");
    await expect(status).toHaveText("Hover a day for detail");
    await expect(status).toHaveAttribute("aria-live", "polite");

    const day = page.locator(".cal [data-date]").last();
    await day.hover();
    const date = String(await day.getAttribute("data-date"));
    const count = Number(await day.getAttribute("data-count"));
    await expect(status).toHaveText(expectedStatus(date, count));
    await expect(status).toHaveText(STATUS);
  });

  test("the grid is one tab stop and arrow keys move between days", async ({ page }) => {
    await page.goto("/");
    const status = page.getByTestId("contribution-status");
    test.skip((await status.count()) === 0, "tokenless bake: no calendar");
    const days = page.locator(".cal [data-date]");
    await expect(page.locator('.cal [tabindex="0"]')).toHaveCount(1);
    await expect(page.locator(".cal__day--pad[tabindex]")).toHaveCount(0);

    // The grid sits just before the filter, so Shift+Tab from the first chip
    // enters it at its single tab stop: the newest day.
    const newest = days.last();
    await page.getByTestId("repo-filter").getByRole("button").first().focus();
    await page.keyboard.press("Shift+Tab");
    await expect(newest).toBeFocused();
    await expect(status).toHaveText(
      expectedStatus(String(await newest.getAttribute("data-date")), Number(await newest.getAttribute("data-count"))),
    );

    await page.keyboard.press("ArrowUp");
    const previous = days.nth((await days.count()) - 2);
    await expect(previous).toBeFocused();
    await expect(status).toHaveText(
      expectedStatus(
        String(await previous.getAttribute("data-date")),
        Number(await previous.getAttribute("data-count")),
      ),
    );
    await expect(status).toHaveText(STATUS);

    // Leaving the grid by Tab skips the other ~370 days, straight to the filter.
    await page.keyboard.press("Tab");
    await expect(page.getByTestId("repo-filter").getByRole("button").first()).toBeFocused();
    await expect(status).toHaveText("Hover a day for detail");
  });
});
