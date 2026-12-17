import { describe, expect, it } from "vitest";
import { siteConfig } from "../../../src/config.js";
import { renderTool, renderToolList, renderTools } from "../../../src/sections/tools.js";

const languages = { shares: [{ name: "TypeScript" as const, percent: 100 }], since: "2026-06-17" };
const tool = { name: "Playwright", url: "https://playwright.dev" };

describe("renderTool", () => {
  it("links to the official site in a new tab, named by its visible text", () => {
    const link = renderTool(tool).querySelector("a.tool");
    expect(link?.getAttribute("href")).toBe(tool.url);
    expect(link?.getAttribute("target")).toBe("_blank");
    expect(link?.getAttribute("rel")).toBe("noopener noreferrer");
    expect(link?.hasAttribute("aria-label")).toBe(false);
    expect(link?.querySelector(".tool__name")?.textContent).toBe("Playwright");
  });

  it("hides the decorative arrow from assistive tech", () => {
    const arrow = renderTool(tool).querySelector(".tool__arrow");
    expect(arrow?.textContent).toBe("↗");
    expect(arrow?.getAttribute("aria-hidden")).toBe("true");
  });
});

describe("renderToolList", () => {
  it("renders one item per tool, in order", () => {
    const list = renderToolList([tool, { name: "Vitest", url: "https://vitest.dev" }]);
    expect(list.getAttribute("data-testid")).toBe("tool-list");
    expect([...list.querySelectorAll(".tool__name")].map((n) => n.textContent)).toEqual(["Playwright", "Vitest"]);
  });
});

describe("renderTools", () => {
  it("is the #tools section with its label, intro and the curated tools", () => {
    const section = renderTools(siteConfig.tools, siteConfig.ui.sectionLabels.tools, languages);
    expect(section.tagName).toBe("SECTION");
    expect(section.getAttribute("id")).toBe("tools");
    expect(section.getAttribute("aria-labelledby")).toBe("tools-label");
    expect(section.querySelector(".section__label")?.textContent).toBe("~/tools");
    expect(section.querySelector(".section__label-col .section__intro")?.textContent).toBe(
      "What I'm reaching for most right now",
    );
    expect(section.querySelectorAll(".section__content a.tool")).toHaveLength(12);
  });

  it("puts the language bar above the tools, or leaves it out without data", () => {
    const content = renderTools(siteConfig.tools, "~/tools", languages).querySelector(".section__content");
    expect([...(content?.children ?? [])].map((child) => child.className)).toEqual(["langbar", "tools"]);
    const bare = renderTools(siteConfig.tools, "~/tools", { shares: [], since: "2026-06-17" });
    expect(bare.querySelector(".langbar")).toBeNull();
  });
});

describe("the curated tool list", () => {
  it("matches the brief, name for name and URL for URL", () => {
    expect(siteConfig.tools.items).toEqual([
      { name: "TypeScript", url: "https://www.typescriptlang.org" },
      { name: "Python", url: "https://www.python.org" },
      { name: "Playwright", url: "https://playwright.dev" },
      { name: "pytest", url: "https://docs.pytest.org" },
      { name: "Vitest", url: "https://vitest.dev" },
      { name: "FastAPI", url: "https://fastapi.tiangolo.com" },
      { name: "GitHub Actions", url: "https://github.com/features/actions" },
      { name: "Docker", url: "https://www.docker.com" },
      { name: "Proxmox", url: "https://www.proxmox.com" },
      { name: "Terraform", url: "https://developer.hashicorp.com/terraform" },
      { name: "Raspberry Pi", url: "https://www.raspberrypi.com" },
      { name: "Tailscale", url: "https://tailscale.com" },
    ]);
  });
});
