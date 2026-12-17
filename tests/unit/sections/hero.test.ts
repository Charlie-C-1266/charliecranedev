import { describe, expect, it } from "vitest";
import { renderHero, renderHeroEyebrow, renderHeroTitle } from "../../../src/sections/hero.js";
import { siteConfig } from "../../../src/config.js";
import type { HeroContent } from "../../../src/types.js";

const sample: HeroContent = {
  eyebrow: "Long eyebrow · Somewhere",
  eyebrowShort: "Short eyebrow",
  title: "Hello there",
  titleStop: ".",
};

describe("renderHeroTitle", () => {
  it("renders the title followed by the separately styled stop", () => {
    const title = renderHeroTitle(sample);
    expect(title.tagName).toBe("H1");
    expect(title.querySelector(".hero__title-stop")?.textContent).toBe(".");
    expect(title.id).toBe("hero-title");
    expect(title.textContent).toBe("Hello there.");
  });
});

describe("renderHeroEyebrow", () => {
  it("carries both the full and the short eyebrow", () => {
    const eyebrow = renderHeroEyebrow(sample);
    expect(eyebrow.querySelector(".hero__eyebrow--long")?.textContent).toBe(sample.eyebrow);
    expect(eyebrow.querySelector(".hero__eyebrow--short")?.textContent).toBe(sample.eyebrowShort);
  });
});

describe("renderHero", () => {
  it("is the #top section holding only the eyebrow and headline", () => {
    const hero = renderHero(siteConfig.hero);
    expect(hero.getAttribute("id")).toBe("top");
    expect(hero.getAttribute("aria-labelledby")).toBe("hero-title");
    expect(hero.querySelector("h1")?.textContent).toBe("I write tests that run themselves.");
    expect(hero.querySelector(".hero__eyebrow--long")?.textContent).toBe(
      "Senior Test Engineer · Test Automation & DevOps · Bristol, UK",
    );
    expect(hero.querySelector(".hero__eyebrow--short")?.textContent).toBe("Senior Test Engineer · Bristol, UK");
    expect(hero.querySelectorAll("a")).toHaveLength(0);
    expect(hero.querySelectorAll("p")).toHaveLength(1);
  });
});
