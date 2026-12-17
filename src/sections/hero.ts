import { el } from "../dom.js";
import type { HeroContent } from "../types.js";

/** Id of the hero headline, which names the hero section. */
export const HERO_TITLE_ID = "hero-title";

/** Hero H1: the title text followed by its accent full stop. */
export function renderHeroTitle(hero: HeroContent): HTMLHeadingElement {
  return el("h1", {
    class: "hero__title",
    attrs: { id: HERO_TITLE_ID },
    children: [hero.title, el("span", { class: "hero__title-stop", text: hero.titleStop })],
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

/** Hero (`#top`): the eyebrow and the headline, nothing else. */
export function renderHero(hero: HeroContent): HTMLElement {
  return el("section", {
    class: "hero",
    attrs: { id: "top", "aria-labelledby": HERO_TITLE_ID },
    children: [renderHeroEyebrow(hero), renderHeroTitle(hero)],
  });
}
