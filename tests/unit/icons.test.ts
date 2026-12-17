import { describe, expect, it } from "vitest";
import { type IconName, icon } from "../../src/icons.js";

const ALL: IconName[] = ["github", "linkedin", "briefcase", "moon", "sun", "menu", "close"];

describe("icon", () => {
  it.each(ALL)("draws %s as a decorative inline SVG", (name) => {
    const svg = icon(name);
    expect(svg.namespaceURI).toBe("http://www.w3.org/2000/svg");
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(svg.getAttribute("focusable")).toBe("false");
    expect(svg.getAttribute("class")).toBe(`icon icon--${name}`);
    expect(svg.childElementCount).toBeGreaterThan(0);
  });

  it("draws line icons at 19px with a 1.7 stroke", () => {
    for (const name of ["moon", "sun", "briefcase", "menu", "close"] as const) {
      const svg = icon(name);
      expect(svg.getAttribute("width")).toBe("19");
      expect(svg.getAttribute("stroke-width")).toBe("1.7");
      expect(svg.getAttribute("fill")).toBe("none");
      expect(svg.getAttribute("stroke")).toBe("currentColor");
    }
  });

  it("fills the brand marks with the current colour", () => {
    const svg = icon("github");
    expect(svg.getAttribute("fill")).toBe("currentColor");
    expect(svg.getAttribute("stroke")).toBeNull();
    expect(svg.getAttribute("width")).toBe("18");
  });

  it("takes an explicit size", () => {
    expect(icon("sun", 24).getAttribute("height")).toBe("24");
  });
});
