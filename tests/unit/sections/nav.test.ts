import { describe, expect, it } from "vitest";
import { renderBrand, renderNav, renderThemeToggle } from "../../../src/sections/nav.js";
import { siteConfig } from "../../../src/config.js";

describe("renderThemeToggle", () => {
  it("is a button with the test hook and the given initial label", () => {
    const button = renderThemeToggle(siteConfig.ui.themeToggle.toDark);
    expect(button.tagName).toBe("BUTTON");
    expect(button.getAttribute("type")).toBe("button");
    expect(button.getAttribute("data-testid")).toBe("theme-toggle");
    expect(button.textContent).toBe(siteConfig.ui.themeToggle.toDark);
    expect(button.getAttribute("aria-pressed")).toBe("false");
  });
});

describe("renderBrand", () => {
  it("shows the brand, faint tld and blinking cursor", () => {
    const brand = renderBrand(siteConfig.identity);
    expect(brand.textContent).toBe("charliecrane.dev_");
    expect(brand.querySelector(".nav__brand-tld")?.textContent).toBe(".dev");
    expect(brand.querySelector(".nav__cursor")?.textContent).toBe("_");
  });
});

describe("renderNav", () => {
  it("renders the links, toggle and contact chip", () => {
    const nav = renderNav(siteConfig);
    expect(nav.tagName).toBe("HEADER");
    expect(nav.querySelector(".status-dot")).toBeNull();
    expect(nav.textContent).not.toContain("build");
    const links = [...nav.querySelectorAll(".nav__link")];
    expect(links.map((link) => link.textContent)).toEqual(["Tools", "Activity", "Writing"]);
    expect(links.map((link) => link.getAttribute("href"))).toEqual(["#tools", "#activity", "#writing"]);
    expect(nav.querySelector('[data-testid="theme-toggle"]')).not.toBeNull();

    const contact = nav.querySelector(".chip");
    expect(contact?.getAttribute("href")).toBe(`mailto:${siteConfig.identity.email}`);
    expect(contact?.textContent).toBe(siteConfig.ui.contactCta);
  });
});
