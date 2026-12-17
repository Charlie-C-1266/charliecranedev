import { describe, expect, it } from "vitest";
import { renderTools } from "../../../src/sections/tools.js";
import { siteConfig } from "../../../src/config.js";

describe("renderTools", () => {
  it("is the #tools section with its label and intro", () => {
    const section = renderTools(siteConfig.tools, siteConfig.ui.sectionLabels.tools);
    expect(section.tagName).toBe("SECTION");
    expect(section.getAttribute("id")).toBe("tools");
    expect(section.getAttribute("aria-labelledby")).toBe("tools-label");
    expect(section.querySelector(".section__label")?.textContent).toBe("~/tools");
    expect(section.querySelector(".section__label-col .section__intro")?.textContent).toBe(
      "What I'm reaching for most right now",
    );
  });
});
