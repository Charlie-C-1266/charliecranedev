import { describe, expect, it } from "vitest";
import { siteConfig } from "../../../src/config.js";
import {
  MENU_PANEL_ID,
  renderHeader,
  renderMenuButton,
  renderSocialIcon,
  renderThemeToggle,
  renderWordmark,
  withBase,
} from "../../../src/sections/header.js";

describe("withBase", () => {
  it("prefixes in-page anchors only", () => {
    expect(withBase("#tools", "/")).toBe("/#tools");
    expect(withBase("#tools", "")).toBe("#tools");
    expect(withBase("https://x.dev", "/")).toBe("https://x.dev");
  });
});

describe("renderWordmark", () => {
  it("links charliecrane + muted .dev + a hidden caret to #top", () => {
    const mark = renderWordmark(siteConfig.identity);
    expect(mark.tagName).toBe("A");
    expect(mark.getAttribute("href")).toBe("#top");
    expect(mark.textContent).toBe("charliecrane.dev_");
    expect(mark.querySelector(".wordmark__tld")?.textContent).toBe(".dev");
    const caret = mark.querySelector(".wordmark__caret");
    expect(caret?.textContent).toBe("_");
    expect(caret?.getAttribute("aria-hidden")).toBe("true");
  });

  it("points at the homepage from other pages", () => {
    expect(renderWordmark(siteConfig.identity, "/").getAttribute("href")).toBe("/#top");
  });
});

describe("renderThemeToggle", () => {
  it("is a labelled icon button starting on the moon", () => {
    const button = renderThemeToggle(siteConfig.ui.themeToggle);
    expect(button.getAttribute("type")).toBe("button");
    expect(button.getAttribute("data-testid")).toBe("theme-toggle");
    expect(button.getAttribute("aria-label")).toBe("Switch to dark mode");
    expect(button.querySelector("svg.icon--moon")?.getAttribute("aria-hidden")).toBe("true");
    expect(button.textContent).toBe("");
  });
});

describe("renderSocialIcon", () => {
  it("is an icon-only link named by aria-label and title, opening in a new tab", () => {
    const [, , portfolio] = siteConfig.socials;
    const link = renderSocialIcon(portfolio!);
    expect(link.getAttribute("href")).toBe("https://charlie-c-1266.github.io/my-portfolio/");
    expect(link.getAttribute("aria-label")).toBe("Portfolio & CV");
    expect(link.getAttribute("title")).toBe("Portfolio & CV");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    expect(link.querySelector("svg.icon--briefcase")).not.toBeNull();
  });
});

describe("renderMenuButton", () => {
  it("controls the nav and starts collapsed", () => {
    const button = renderMenuButton("Menu");
    expect(button.getAttribute("aria-label")).toBe("Menu");
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(button.getAttribute("aria-controls")).toBe(MENU_PANEL_ID);
  });
});

describe("renderHeader", () => {
  it("renders wordmark, menu button, nav, icons, toggle and contact pill in order", () => {
    const header = renderHeader(siteConfig);
    expect(header.tagName).toBe("HEADER");
    const inner = header.firstElementChild!;
    expect([...inner.children].map((child) => child.className)).toEqual([
      "wordmark",
      "icon-button menu-button",
      "site-nav",
      "site-header__icons",
      "icon-button theme-toggle",
      "cta-pill",
    ]);
  });

  it("has a Primary nav with the three section links", () => {
    const header = renderHeader(siteConfig);
    const nav = header.querySelector("nav");
    expect(nav?.getAttribute("aria-label")).toBe("Primary");
    expect(nav?.id).toBe(MENU_PANEL_ID);
    const links = [...header.querySelectorAll(".site-nav__link")];
    expect(links.map((link) => link.textContent)).toEqual(["Tools", "Activity", "Writing"]);
    expect(links.map((link) => link.getAttribute("href"))).toEqual(["#tools", "#activity", "#writing"]);
  });

  it("shows GitHub, LinkedIn and Portfolio icons", () => {
    const header = renderHeader(siteConfig);
    const icons = [...header.querySelectorAll(".social-icon")].map((link) => link.getAttribute("aria-label"));
    expect(icons).toEqual(["GitHub", "LinkedIn", "Portfolio & CV"]);
    expect(header.querySelector(".social-icon .icon--github")).not.toBeNull();
    expect(header.querySelector(".social-icon .icon--linkedin")).not.toBeNull();
  });

  it("ends with the Get in touch mailto pill", () => {
    const contact = renderHeader(siteConfig).querySelector(".cta-pill");
    expect(contact?.textContent).toBe("Get in touch");
    expect(contact?.getAttribute("href")).toBe("mailto:hello@charliecrane.dev");
  });

  it("points the nav at the homepage when rendered elsewhere", () => {
    const header = renderHeader(siteConfig, "/");
    expect(header.querySelector(".site-nav__link")?.getAttribute("href")).toBe("/#tools");
  });
});
