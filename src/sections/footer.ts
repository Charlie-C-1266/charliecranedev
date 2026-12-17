import { el, linkTo } from "../dom.js";
import type { SiteConfig } from "../types.js";

/** Footer CTA band: headline, email + socials. */
export function renderFooter(config: SiteConfig): HTMLElement {
  const { footer, socials } = config;

  const email = el("a", {
    class: "site-footer__email",
    text: footer.email,
    attrs: { href: `mailto:${footer.email}` },
  });

  const socialLinks = el("div", {
    class: "site-footer__socials",
    children: socials.map((social) => linkTo(social.href, "social", [social.label])),
  });

  const inner = el("div", {
    class: "wrap site-footer__inner",
    children: [
      el("h2", { class: "site-footer__title", text: footer.title }),
      el("div", { class: "site-footer__row", children: [email, socialLinks] }),
    ],
  });

  return el("footer", { class: "site-footer", attrs: { id: "contact" }, children: [inner] });
}
