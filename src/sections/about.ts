import { el } from "../dom.js";
import type { AboutContent, AboutHighlight } from "../types.js";
import { renderSection } from "./shell.js";

/** One highlight row: a `<dt>` term followed by its `<dd>` detail. */
export function renderAboutHighlight(item: AboutHighlight): HTMLElement[] {
  return [el("dt", { class: "about__term", text: item.term }), el("dd", { class: "about__detail", text: item.detail })];
}

/** About (`~/about`): the bio paragraph beside a two-column definition list. */
export function renderAbout(about: AboutContent, label: string): HTMLElement {
  const body = el("div", {
    class: "about",
    children: [
      el("p", { class: "about__lead", text: about.lead }),
      el("dl", { class: "about__list", children: about.highlights.flatMap(renderAboutHighlight) }),
    ],
  });
  return renderSection({ id: "about", label, content: [body] });
}
