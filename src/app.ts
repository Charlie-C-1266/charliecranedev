import { el } from "./dom.js";
import { bindMenu } from "./menu.js";
import { renderAbout } from "./sections/about.js";
import { renderActivity } from "./sections/activity.js";
import { renderFooter } from "./sections/footer.js";
import { MENU_PANEL_ID, renderHeader } from "./sections/header.js";
import { renderHero } from "./sections/hero.js";
import { renderTools } from "./sections/tools.js";
import { renderWriting } from "./sections/writing.js";
import type { ThemeController } from "./theme.js";
import type { ActivityData, SiteConfig } from "./types.js";

/** Id of the page's main landmark, the skip link's target. */
export const MAIN_ID = "main";

/** Build the page: header, a main landmark holding the hero and the sections, and the footer. */
export function renderPage(config: SiteConfig, data: ActivityData): HTMLElement[] {
  const main = el("main", {
    class: "site-main",
    attrs: { id: MAIN_ID, tabindex: "-1" },
    children: [
      renderHero(config.hero),
      renderAbout(config.about, config.ui.sectionLabels.about),
      renderTools(config.tools, config.ui.sectionLabels.tools, { shares: data.languages, since: data.languageSince }),
      renderActivity(data, config.activity, config.ui.sectionLabels.activity),
      renderWriting(config.posts, config.ui),
    ],
  });
  return [renderHeader(config), main, renderFooter(config)];
}

/**
 * Wire a rendered header: the theme toggle and the mobile menu. Shared by the
 * homepage and the blog pages, so both behave the same.
 */
export function bindHeader(header: HTMLElement, theme: ThemeController): void {
  theme.init();
  const toggle = header.querySelector<HTMLButtonElement>('[data-testid="theme-toggle"]');
  if (toggle) {
    theme.bindToggle(toggle);
  }
  const menuButton = header.querySelector<HTMLButtonElement>('[data-testid="menu-button"]');
  const panel = header.querySelector<HTMLElement>(`#${MENU_PANEL_ID}`);
  if (menuButton && panel) {
    bindMenu(header, menuButton, panel);
  }
}

/** Everything {@link mountApp} needs, injected so the wiring stays testable. */
export interface MountOptions {
  root: HTMLElement;
  config: SiteConfig;
  /** GitHub activity baked at build time (see src/seed.ts). */
  activity: ActivityData;
  theme: ThemeController;
}

/**
 * Render the page from the build-baked data and wire the header. There is no
 * runtime GitHub fetch: the build bake plus the nightly rebuild is the single
 * source, so every number on the page agrees with every other.
 */
export function mountApp(options: MountOptions): void {
  const { root, config, activity, theme } = options;
  root.classList.add("app");
  root.replaceChildren(...renderPage(config, activity));
  // On narrow screens the calendar scrolls inside its box: start at the newest weeks.
  const calendar = root.querySelector<HTMLElement>(".cal-scroll");
  if (calendar) {
    calendar.scrollLeft = calendar.scrollWidth;
  }
  const header = root.querySelector<HTMLElement>("header");
  if (header) {
    bindHeader(header, theme);
  }
}

/**
 * Mount the shared header on a static blog page: render it into `mount` with
 * its in-page links pointing back at the homepage, then wire it.
 */
export function mountHeader(mount: HTMLElement, config: SiteConfig, theme: ThemeController): void {
  const header = renderHeader(config, "/");
  mount.replaceWith(header);
  bindHeader(header, theme);
}
