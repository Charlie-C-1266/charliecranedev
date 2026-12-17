import { expect, test } from "@playwright/test";

/** Brief §4: the curated tools and their official sites, in order. */
const TOOLS: ReadonlyArray<readonly [string, string]> = [
  ["TypeScript", "https://www.typescriptlang.org"],
  ["Python", "https://www.python.org"],
  ["Playwright", "https://playwright.dev"],
  ["pytest", "https://docs.pytest.org"],
  ["Vitest", "https://vitest.dev"],
  ["FastAPI", "https://fastapi.tiangolo.com"],
  ["GitHub Actions", "https://github.com/features/actions"],
  ["Docker", "https://www.docker.com"],
  ["Proxmox", "https://www.proxmox.com"],
  ["Terraform", "https://developer.hashicorp.com/terraform"],
  ["Raspberry Pi", "https://www.raspberrypi.com"],
  ["Tailscale", "https://tailscale.com"],
];

test.describe("tools", () => {
  test("lists all 12 tools in order, each linking to its official site", async ({ page }) => {
    await page.goto("/");
    const tools = page.getByTestId("tool-list").locator("a.tool");
    await expect(tools.locator(".tool__name")).toHaveText(TOOLS.map(([name]) => name));
    const hrefs = await tools.evaluateAll((links) => links.map((link) => link.getAttribute("href")));
    expect(hrefs).toEqual(TOOLS.map(([, url]) => url));
  });

  test("the language bar shows its legend and a computed caption", async ({ page }) => {
    await page.goto("/");
    const bar = page.getByTestId("language-bar");
    await expect(bar.locator(".langbar__key").first()).toBeVisible();
    await expect(bar.locator(".langbar__caption")).toHaveText(
      /^Share of code across repos I've pushed to since (January|February|March|April|May|June|July|August|September|October|November|December)$/,
    );
  });
});
