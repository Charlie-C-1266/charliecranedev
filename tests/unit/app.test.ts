import { describe, expect, it } from "vitest";
import { bindHeader, MAIN_ID, mountApp, mountHeader, renderPage } from "../../src/app.js";
import { siteConfig } from "../../src/config.js";
import { renderHeader } from "../../src/sections/header.js";
import { seedActivity } from "../../src/seed.js";
import { ThemeController } from "../../src/theme.js";
import { activityFixture, fakeMedia, MemoryStorage } from "./helpers.js";

const activity = activityFixture({ publicRepoCount: 42 });

function makeTheme(): ThemeController {
  return new ThemeController({
    labels: siteConfig.ui.themeToggle,
    root: document.documentElement,
    storage: new MemoryStorage(),
    media: fakeMedia(false),
    themeColor: null,
  });
}

describe("renderPage", () => {
  it("builds the header, a main holding the hero and four sections, and the footer", () => {
    const [header, main, footer, ...rest] = renderPage(siteConfig, seedActivity);
    expect(rest).toHaveLength(0);
    expect(header?.tagName).toBe("HEADER");
    expect(main?.tagName).toBe("MAIN");
    expect(main?.id).toBe(MAIN_ID);
    expect(main?.getAttribute("tabindex")).toBe("-1");
    expect([...(main?.children ?? [])].map((section) => section.id)).toEqual([
      "top",
      "about",
      "tools",
      "activity",
      "writing",
    ]);
    expect(footer?.tagName).toBe("FOOTER");
  });

  it("gives every content section the shared shell", () => {
    const [, main] = renderPage(siteConfig, seedActivity);
    expect(main?.querySelectorAll("section.section")).toHaveLength(4);
  });
});

describe("mountApp", () => {
  it("renders the page from the given activity data, applies the theme and binds the header", () => {
    const root = document.createElement("div");
    const theme = makeTheme();
    mountApp({ root, config: siteConfig, activity, theme });

    expect(root.classList.contains("app")).toBe(true);
    expect(root.querySelector("header.site-header")).not.toBeNull();
    expect(root.querySelector(".commit__sha")?.textContent).toBe("aaaaaa");
    expect(root.querySelector('[data-testid="activity-headline"]')?.textContent).toContain("42 public repos");
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");

    root.querySelector<HTMLButtonElement>('[data-testid="theme-toggle"]')?.click();
    expect(theme.theme).toBe("dark");

    const menu = root.querySelector<HTMLButtonElement>('[data-testid="menu-button"]');
    menu?.click();
    expect(menu?.getAttribute("aria-expanded")).toBe("true");
  });

  it("starts the calendar scrolled to the newest weeks, and mounts without one", () => {
    const root = document.createElement("div");
    mountApp({ root, config: siteConfig, activity, theme: makeTheme() });
    expect(root.querySelector(".cal-scroll")).not.toBeNull();
    const bare = document.createElement("div");
    mountApp({ root: bare, config: siteConfig, activity: activityFixture({ weeks: [] }), theme: makeTheme() });
    expect(bare.querySelector(".cal-scroll")).toBeNull();
  });

  it("still mounts when the rendered page has no header", () => {
    const root = document.createElement("div");
    const original = root.replaceChildren.bind(root);
    root.replaceChildren = (...nodes) => {
      original(...nodes);
      root.querySelector("header")?.remove();
    };
    expect(() => mountApp({ root, config: siteConfig, activity, theme: makeTheme() })).not.toThrow();
  });
});

describe("bindHeader", () => {
  it("tolerates a header without a toggle or menu", () => {
    const header = renderHeader(siteConfig);
    header.querySelector('[data-testid="theme-toggle"]')?.remove();
    header.querySelector('[data-testid="menu-button"]')?.remove();
    expect(() => bindHeader(header, makeTheme())).not.toThrow();
  });
});

describe("mountHeader", () => {
  it("replaces the placeholder with the shared header, linking back to the homepage", () => {
    const page = document.createElement("div");
    const mount = document.createElement("div");
    page.append(mount);
    const theme = makeTheme();
    mountHeader(mount, siteConfig, theme);

    const header = page.querySelector("header.site-header");
    expect(header).not.toBeNull();
    expect(header?.querySelector(".wordmark")?.getAttribute("href")).toBe("/#top");
    header?.querySelector<HTMLButtonElement>('[data-testid="theme-toggle"]')?.click();
    expect(theme.theme).toBe("dark");
  });
});
