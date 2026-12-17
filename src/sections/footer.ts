import { el, linkTo } from "../dom.js";
import type { SiteConfig } from "../types.js";

/** The bottom-row credit, e.g. "© 2026 Charlie Crane · Bristol", for the year of `now`. */
export function copyrightLine(credit: string, now: Date = new Date()): string {
  return `© ${now.getFullYear()} ${credit}`;
}

/** Footer: the headline, the email link and a bottom row with the credit and social links. */
export function renderFooter(config: SiteConfig, now: Date = new Date()): HTMLElement {
  const { footer, socials } = config;

  const email = el("a", {
    class: "site-footer__email",
    text: footer.email,
    attrs: { href: `mailto:${footer.email}` },
  });

  const links = el("ul", {
    class: "site-footer__links",
    children: socials.map((social) =>
      el("li", { children: [linkTo(social.href, "site-footer__link", [social.shortLabel])] }),
    ),
  });

  const bottom = el("div", {
    class: "site-footer__bottom",
    children: [el("p", { class: "site-footer__credit", text: copyrightLine(footer.credit, now) }), links],
  });

  return el("footer", {
    class: "site-footer",
    attrs: { id: "contact" },
    children: [
      el("div", {
        class: "site-footer__inner",
        children: [el("h2", { class: "site-footer__title", text: footer.title }), email, bottom],
      }),
    ],
  });
}
