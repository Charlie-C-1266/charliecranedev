import { el } from "../dom.js";
import type { HeroContent } from "../types.js";

/** Hero H1: the title text followed by its accent full stop. */
export function renderHeroTitle(hero: HeroContent): HTMLHeadingElement {
  return el("h1", {
    class: "hero__title",
    children: [hero.title, el("span", { class: "hero__title-dot", text: hero.titleStop })],
  });
}

/**
 * The eyebrow above the headline. Both the full and the short (mobile) wording
 * are rendered; CSS shows exactly one of them per viewport.
 */
export function renderHeroEyebrow(hero: HeroContent): HTMLParagraphElement {
  return el("p", {
    class: "hero__kicker",
    children: [
      el("span", { class: "hero__eyebrow hero__eyebrow--long", text: hero.eyebrow }),
      el("span", { class: "hero__eyebrow hero__eyebrow--short", text: hero.eyebrowShort }),
    ],
  });
}

/** Hero: the eyebrow and the headline, nothing else. */
export function renderHero(hero: HeroContent): HTMLElement {
  return el("section", {
    class: "hero",
    // The intro landmark and skip-link target.
    attrs: { id: "intro", "aria-label": "Introduction" },
    children: [el("div", { children: [renderHeroEyebrow(hero), renderHeroTitle(hero)] })],
  });
}
