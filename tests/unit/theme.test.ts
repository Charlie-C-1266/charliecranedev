import { afterEach, describe, expect, it, vi } from "vitest";
import {
  LEGACY_THEME_STORAGE_KEY,
  THEME_COLORS,
  THEME_STORAGE_KEY,
  ThemeController,
  toggleLabel,
} from "../../src/theme.js";
import { siteConfig } from "../../src/config.js";
import { fakeMedia, MemoryStorage, throwingStorage } from "./helpers.js";

// The controller takes its toggle labels from config; the tests inject the
// real ones so behaviour and copy stay in step with the live site.
const labels = siteConfig.ui.themeToggle;

function makeRoot(): HTMLElement {
  return document.createElement("div");
}

describe("toggleLabel", () => {
  it("describes the action the button performs", () => {
    expect(toggleLabel("light", labels)).toBe("Switch to dark mode");
    expect(toggleLabel("dark", labels)).toBe("Switch to light mode");
  });
});

describe("theme storage", () => {
  it("uses the brief's key and remembers the legacy one", () => {
    expect(THEME_STORAGE_KEY).toBe("theme");
    expect(LEGACY_THEME_STORAGE_KEY).toBe("tc-theme");
  });

  it("migrates a choice saved under the legacy key", () => {
    const storage = new MemoryStorage();
    storage.setItem(LEGACY_THEME_STORAGE_KEY, "dark");
    const controller = new ThemeController({ labels, root: makeRoot(), storage, media: fakeMedia(false) });
    expect(controller.resolveInitial()).toBe("dark");
    expect(storage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(storage.getItem(LEGACY_THEME_STORAGE_KEY)).toBeNull();
  });

  it("prefers the current key over the legacy one", () => {
    const storage = new MemoryStorage();
    storage.setItem(THEME_STORAGE_KEY, "light");
    storage.setItem(LEGACY_THEME_STORAGE_KEY, "dark");
    const controller = new ThemeController({ labels, root: makeRoot(), storage, media: fakeMedia(true) });
    expect(controller.resolveInitial()).toBe("light");
  });
});

describe("theme-color meta", () => {
  it("follows the theme", () => {
    const meta = document.createElement("meta");
    const controller = new ThemeController({
      labels,
      root: makeRoot(),
      storage: new MemoryStorage(),
      media: fakeMedia(false),
      themeColor: meta,
    });
    controller.init();
    expect(meta.getAttribute("content")).toBe("#F7F3E8");
    controller.set("dark");
    expect(meta.getAttribute("content")).toBe(THEME_COLORS.dark);
    expect(THEME_COLORS.dark).toBe("#111110");
  });

  it("finds the document's meta by default", () => {
    const meta = document.createElement("meta");
    meta.setAttribute("name", "theme-color");
    document.head.append(meta);
    const controller = new ThemeController({
      labels,
      root: makeRoot(),
      storage: new MemoryStorage(),
      media: fakeMedia(true),
    });
    controller.init();
    expect(meta.getAttribute("content")).toBe("#111110");
    meta.remove();
  });
});

describe("ThemeController.resolveInitial", () => {
  it("prefers a valid stored choice", () => {
    const storage = new MemoryStorage();
    storage.setItem(THEME_STORAGE_KEY, "dark");
    const controller = new ThemeController({ labels, root: makeRoot(), storage, media: fakeMedia(false) });
    expect(controller.resolveInitial()).toBe("dark");
  });

  it("ignores an invalid stored value and falls back to the OS preference", () => {
    const storage = new MemoryStorage();
    storage.setItem(THEME_STORAGE_KEY, "purple");
    const dark = new ThemeController({ labels, root: makeRoot(), storage, media: fakeMedia(true) });
    expect(dark.resolveInitial()).toBe("dark");

    const light = new ThemeController({ labels, root: makeRoot(), storage, media: fakeMedia(false) });
    expect(light.resolveInitial()).toBe("light");
  });

  it("defaults to light when no media query is available", () => {
    const controller = new ThemeController({
      labels,
      root: makeRoot(),
      storage: new MemoryStorage(),
      media: undefined,
    });
    expect(controller.resolveInitial()).toBe("light");
  });

  it("survives a throwing storage by falling back to media", () => {
    const controller = new ThemeController({
      labels,
      root: makeRoot(),
      storage: throwingStorage,
      media: fakeMedia(true),
    });
    expect(controller.resolveInitial()).toBe("dark");
  });
});

describe("ThemeController state", () => {
  it("init applies the resolved theme to the root without persisting", () => {
    const root = makeRoot();
    const storage = new MemoryStorage();
    const controller = new ThemeController({ labels, root, storage, media: fakeMedia(true) });
    expect(controller.init()).toBe("dark");
    expect(root.getAttribute("data-theme")).toBe("dark");
    expect(storage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });

  it("set applies and persists", () => {
    const root = makeRoot();
    const storage = new MemoryStorage();
    const controller = new ThemeController({ labels, root, storage, media: fakeMedia(false) });
    controller.set("dark");
    expect(controller.theme).toBe("dark");
    expect(root.getAttribute("data-theme")).toBe("dark");
    expect(storage.getItem(THEME_STORAGE_KEY)).toBe("dark");
  });

  it("toggle flips between themes", () => {
    const controller = new ThemeController({
      labels,
      root: makeRoot(),
      storage: new MemoryStorage(),
      media: fakeMedia(false),
    });
    controller.init();
    expect(controller.toggle()).toBe("dark");
    expect(controller.toggle()).toBe("light");
  });

  it("swallows persistence errors on set", () => {
    const root = makeRoot();
    const controller = new ThemeController({ labels, root, storage: throwingStorage, media: fakeMedia(false) });
    expect(() => controller.set("dark")).not.toThrow();
    expect(root.getAttribute("data-theme")).toBe("dark");
  });
});

describe("ThemeController.bindToggle", () => {
  it("shows a moon in light mode and a sun in dark mode, labelled with the action", () => {
    const root = makeRoot();
    const controller = new ThemeController({ labels, root, storage: new MemoryStorage(), media: fakeMedia(false) });
    controller.init();

    const button = document.createElement("button");
    controller.bindToggle(button);
    expect(button.querySelector("svg.icon--moon")).not.toBeNull();
    expect(button.getAttribute("aria-label")).toBe("Switch to dark mode");
    expect(button.getAttribute("title")).toBe("Switch to dark mode");

    button.click();
    expect(controller.theme).toBe("dark");
    expect(button.querySelector("svg.icon--sun")).not.toBeNull();
    expect(button.querySelector("svg.icon--moon")).toBeNull();
    expect(button.getAttribute("aria-label")).toBe("Switch to light mode");
  });

  it("applies the change through the injected reveal, from the clicked button", () => {
    const reveal = vi.fn(async (apply: () => void) => apply());
    const controller = new ThemeController({
      labels,
      root: makeRoot(),
      storage: new MemoryStorage(),
      media: fakeMedia(false),
      reveal,
    });
    controller.init();
    const button = document.createElement("button");
    controller.bindToggle(button);

    button.click();
    expect(reveal).toHaveBeenCalledWith(expect.any(Function), button);
    expect(controller.theme).toBe("dark");
  });
});

describe("ThemeController default dependencies", () => {
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    if (originalMatchMedia) {
      window.matchMedia = originalMatchMedia;
    } else {
      Reflect.deleteProperty(window, "matchMedia");
    }
    window.localStorage.clear();
  });

  it("reads localStorage and a missing matchMedia defaults to light", () => {
    Reflect.deleteProperty(window, "matchMedia");
    const controller = new ThemeController({ labels });
    expect(controller.resolveInitial()).toBe("light");
  });

  it("uses window.matchMedia when present", () => {
    window.matchMedia = ((): MediaQueryList => fakeMedia(true)) as typeof window.matchMedia;
    const controller = new ThemeController({ labels });
    expect(controller.resolveInitial()).toBe("dark");
  });
});
