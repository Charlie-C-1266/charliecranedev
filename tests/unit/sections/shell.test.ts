import { describe, expect, it } from "vitest";
import { el } from "../../../src/dom.js";
import { renderSection, sectionLabelId } from "../../../src/sections/shell.js";

describe("renderSection", () => {
  it("builds the labelled shell: label column with the heading, then the content", () => {
    const section = renderSection({
      id: "tools",
      label: "~/tools",
      aside: [el("p", { text: "intro" })],
      content: [el("div", { class: "body" })],
    });
    expect(section.tagName).toBe("SECTION");
    expect(section.className).toBe("section");
    expect(section.id).toBe("tools");
    expect(section.getAttribute("data-testid")).toBe("section-tools");
    expect(section.getAttribute("aria-labelledby")).toBe(sectionLabelId("tools"));

    const [labelCol, content] = [...section.children];
    expect(labelCol?.className).toBe("section__label-col");
    const heading = labelCol?.querySelector("h2.section__label");
    expect(heading?.id).toBe("tools-label");
    expect(heading?.textContent).toBe("~/tools");
    expect(labelCol?.querySelector("p")?.textContent).toBe("intro");
    expect(content?.className).toBe("section__content");
    expect(content?.querySelector(".body")).not.toBeNull();
  });

  it("works without an aside", () => {
    const section = renderSection({ id: "about", label: "~/about", content: [] });
    expect(section.querySelector(".section__label-col")?.childElementCount).toBe(1);
  });
});
