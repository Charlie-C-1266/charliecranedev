import { describe, expect, it } from "vitest";
import { renderAbout, renderAboutHighlight } from "../../../src/sections/about.js";
import { siteConfig } from "../../../src/config.js";
import type { AboutContent } from "../../../src/types.js";

const sample: AboutContent = {
  lead: "A short bio.",
  highlights: [
    { term: "Focus", detail: "Test automation" },
    { term: "Open to", detail: "New challenges" },
  ],
};

describe("renderAboutHighlight", () => {
  it("returns a dt/dd pair carrying the term and detail", () => {
    const [dt, dd] = renderAboutHighlight({ term: "Focus", detail: "Automation" });
    expect(dt?.tagName).toBe("DT");
    expect(dt?.textContent).toBe("Focus");
    expect(dd?.tagName).toBe("DD");
    expect(dd?.textContent).toBe("Automation");
  });
});

describe("renderAbout", () => {
  it("is the #about section shell, labelled by its ~/about heading", () => {
    const section = renderAbout(sample, "~/about");
    expect(section.tagName).toBe("SECTION");
    expect(section.getAttribute("id")).toBe("about");
    expect(section.classList.contains("section")).toBe(true);
    expect(section.getAttribute("aria-labelledby")).toBe("about-label");
    expect(section.querySelector("#about-label")?.textContent).toBe("~/about");
  });

  it("renders the bio as a single paragraph and no links", () => {
    const section = renderAbout(sample, "~/about");
    const leads = section.querySelectorAll(".about__lead");
    expect(leads).toHaveLength(1);
    expect(leads[0]?.textContent).toBe("A short bio.");
    expect(section.querySelectorAll("a")).toHaveLength(0);
  });

  it("renders a dt/dd pair per highlight, in order", () => {
    const section = renderAbout(sample, "~/about");
    expect(section.querySelectorAll(".about__list dt")).toHaveLength(2);
    expect(section.querySelectorAll(".about__list dd")).toHaveLength(2);
    expect(section.querySelector(".about__term")?.textContent).toBe("Focus");
  });

  it("renders the configured copy word for word", () => {
    const section = renderAbout(siteConfig.about, siteConfig.ui.sectionLabels.about);
    expect(section.querySelector(".about__lead")?.textContent).toBe(
      "I'm Charlie — a Bristol-based senior test engineer. This is where I share the tools I'm using, " +
        "the projects I'm working on and the occasional write-up.",
    );
    const terms = [...section.querySelectorAll(".about__term")].map((dt) => dt.textContent);
    expect(terms).toEqual(["Focus", "Toolbox", "Current Projects"]);
    const details = [...section.querySelectorAll(".about__detail")].map((dd) => dd.textContent);
    expect(details).toEqual([
      "Test automation, CI/CD and DevOps — shift-left quality from commit to production.",
      "Playwright, pytest, GitHub Actions, TypeScript, Python, observability.",
      "PiLedger & Home Automation Tools",
    ]);
  });
});
