import { expect, test } from "@playwright/test";
import { openMenuIfMobile } from "./helpers";

const NAV = [
  { label: "Tools", id: "tools" },
  { label: "Activity", id: "activity" },
  { label: "Writing", id: "writing" },
] as const;

test.describe("primary nav", () => {
  for (const { label, id } of NAV) {
    test(`"${label}" scrolls to #${id} and sets the hash`, async ({ page }) => {
      await page.goto("/");
      await openMenuIfMobile(page);
      await page.locator(".site-nav__link", { hasText: label }).click();

      await expect(page).toHaveURL(new RegExp(`#${id}$`));
      const section = page.getByTestId(`section-${id}`);
      await expect(section).toBeInViewport();
      // Near the top, or as near as the page allows: the last section can't
      // reach the top once the page is scrolled to the bottom. Smooth
      // scrolling takes a moment, hence the poll.
      await expect
        .poll(() =>
          section.evaluate((node) => {
            const top = node.getBoundingClientRect().top;
            const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
            return (top >= -1 && top <= 40) || (atBottom && top >= -1 && top < window.innerHeight);
          }),
        )
        .toBe(true);
    });
  }
});
