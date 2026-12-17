import { describe, expect, it } from "vitest";
import { mountApp, renderPage } from "../../src/app.js";
import { ThemeController } from "../../src/theme.js";
import { siteConfig } from "../../src/config.js";
import { seedActivity } from "../../src/seed.js";
import type { ActivityData } from "../../src/types.js";
import { fakeMedia, MemoryStorage } from "./helpers.js";

const activity: ActivityData = {
  commits: [{ hash: "abc123", message: "baked: commit", dateIso: "2026-08-24T11:55:00Z" }],
  github: { ...seedActivity.github, repoCount: 42 },
};

function makeTheme(): ThemeController {
  return new ThemeController({
    labels: siteConfig.ui.themeToggle,
    root: document.documentElement,
    storage: new MemoryStorage(),
    media: fakeMedia(false),
  });
}

describe("renderPage", () => {
  it("builds the header, five sections and the footer in order", () => {
    const sections = renderPage(siteConfig, seedActivity);
    expect(sections.map((section) => section.id)).toEqual([
      "",
      "intro",
      "about",
      "tools",
      "activity",
      "writing",
      "contact",
    ]);
    expect(sections[0]?.tagName).toBe("HEADER");
    expect(sections.at(-1)?.tagName).toBe("FOOTER");
  });
});

describe("mountApp", () => {
  it("renders the page from the given activity data, applies the theme and binds the toggle", () => {
    const root = document.createElement("div");
    const theme = makeTheme();
    mountApp({ root, config: siteConfig, activity, theme });

    expect(root.classList.contains("app")).toBe(true);
    expect(root.querySelector("header.nav")).not.toBeNull();
    expect(root.querySelector(".commit__hash")?.textContent).toBe("abc123");
    expect(root.querySelector('[data-testid="github-caption"]')?.textContent).toContain("42");
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");

    const toggle = root.querySelector<HTMLButtonElement>('[data-testid="theme-toggle"]');
    toggle?.click();
    expect(theme.theme).toBe("dark");
  });

  it("still mounts when the rendered page has no theme toggle", () => {
    const root = document.createElement("div");
    const theme = makeTheme();
    // Simulate a page without the toggle by stripping it after render.
    const original = root.replaceChildren.bind(root);
    root.replaceChildren = (...nodes) => {
      original(...nodes);
      root.querySelector('[data-testid="theme-toggle"]')?.remove();
    };
    expect(() => mountApp({ root, config: siteConfig, activity, theme })).not.toThrow();
    expect(root.querySelector('[data-testid="theme-toggle"]')).toBeNull();
  });
});
