import { expect, type Page } from "@playwright/test";

/** True when the mobile header (menu button, nav folded away) is showing. */
export async function isMobileHeader(page: Page): Promise<boolean> {
  return page.getByTestId("menu-button").isVisible();
}

/** Below 860px the nav and the theme toggle live in the menu: open it if so. */
export async function openMenuIfMobile(page: Page): Promise<void> {
  const menu = page.getByTestId("menu-button");
  if ((await menu.isVisible()) && (await menu.getAttribute("aria-expanded")) !== "true") {
    await menu.click();
    await expect(menu).toHaveAttribute("aria-expanded", "true");
  }
}

/** The theme toggle, with the menu opened first on mobile. */
export async function themeToggle(page: Page) {
  await openMenuIfMobile(page);
  return page.getByTestId("theme-toggle");
}
