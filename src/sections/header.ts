import { el, linkTo } from "../dom.js";
import { icon, type IconName } from "../icons.js";
import type { Identity, SiteConfig, SocialIcon, SocialLink, ThemeToggleLabels } from "../types.js";

/** Id of the nav the mobile menu button shows and hides. */
export const MENU_PANEL_ID = "site-nav";

const SOCIAL_ICONS: Readonly<Record<SocialIcon, IconName>> = {
  github: "github",
  linkedin: "linkedin",
  portfolio: "briefcase",
};

/**
 * Point an in-page anchor at the homepage when the header is rendered on
 * another page (the blog passes `base` "/"); other links are left alone.
 */
export function withBase(href: string, base: string): string {
  return href.startsWith("#") ? `${base}${href}` : href;
}

/** The wordmark: `charliecrane` + `.dev` + a blinking `_`, linking to the top of the homepage. */
export function renderWordmark(identity: Identity, base = ""): HTMLAnchorElement {
  return el("a", {
    class: "wordmark",
    attrs: { href: withBase("#top", base) },
    children: [
      identity.brand,
      el("span", { class: "wordmark__tld", text: identity.brandTld }),
      el("span", { class: "wordmark__caret", text: "_", attrs: { "aria-hidden": "true" } }),
    ],
  });
}

/**
 * The theme toggle: a 44px icon button. It starts as the light-mode moon;
 * once bound, ThemeController keeps its icon and label in step with the theme.
 */
export function renderThemeToggle(labels: ThemeToggleLabels): HTMLButtonElement {
  return el("button", {
    class: "icon-button theme-toggle",
    attrs: {
      type: "button",
      "data-testid": "theme-toggle",
      "aria-label": labels.toDark,
      title: labels.toDark,
    },
    children: [icon("moon")],
  });
}

/** An icon-only social link, named by its aria-label and title. */
export function renderSocialIcon(social: SocialLink): HTMLAnchorElement {
  return linkTo(social.href, "icon-button social-icon", [icon(SOCIAL_ICONS[social.icon])], {
    "aria-label": social.label,
    title: social.label,
  });
}

/** The mobile menu button. It controls the primary nav; menu.ts keeps its state. */
export function renderMenuButton(label: string): HTMLButtonElement {
  return el("button", {
    class: "icon-button menu-button",
    attrs: {
      type: "button",
      "aria-label": label,
      "aria-expanded": "false",
      "aria-controls": MENU_PANEL_ID,
      "data-testid": "menu-button",
    },
    children: [icon("menu")],
  });
}

/**
 * The site header. In DOM order: wordmark, menu button (mobile only), primary
 * nav, social icons, theme toggle, "Get in touch". On desktop that's the
 * brief's left-to-right order; on mobile the nav and toggle fold into the menu.
 */
export function renderHeader(config: SiteConfig, base = ""): HTMLElement {
  const { identity, nav, socials, ui } = config;

  const navLinks = el("ul", {
    class: "site-nav__list",
    children: nav.map((item) =>
      el("li", {
        children: [el("a", { class: "site-nav__link", text: item.label, attrs: { href: withBase(item.href, base) } })],
      }),
    ),
  });

  const primary = el("nav", {
    class: "site-nav",
    attrs: { id: MENU_PANEL_ID, "aria-label": "Primary" },
    children: [navLinks],
  });

  const icons = el("div", { class: "site-header__icons", children: socials.map(renderSocialIcon) });

  const contact = el("a", {
    class: "cta-pill",
    text: ui.contactCta,
    attrs: { href: `mailto:${identity.email}` },
  });

  const inner = el("div", {
    class: "site-header__inner",
    children: [
      renderWordmark(identity, base),
      renderMenuButton(ui.menu),
      primary,
      icons,
      renderThemeToggle(ui.themeToggle),
      contact,
    ],
  });

  return el("header", { class: "site-header", attrs: { "data-testid": "site-header" }, children: [inner] });
}
