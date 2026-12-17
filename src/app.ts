import type { ThemeController } from "./theme.js";
import type { ActivityData, SiteConfig } from "./types.js";
import { renderAbout } from "./sections/about.js";
import { renderActivity } from "./sections/activity.js";
import { renderFooter } from "./sections/footer.js";
import { renderHero } from "./sections/hero.js";
import { renderNav } from "./sections/nav.js";
import { renderTools } from "./sections/tools.js";
import { renderWriting } from "./sections/writing.js";

/** Build every section, top-to-bottom, from config + the build-baked activity data. */
export function renderPage(config: SiteConfig, data: ActivityData): HTMLElement[] {
  return [
    renderNav(config),
    renderHero(config.hero),
    renderAbout(config.about, config.ui.sectionLabels.about),
    renderTools(config.tools, config.ui.sectionLabels.tools),
    renderActivity(config, data),
    renderWriting(config.posts, config.ui),
    renderFooter(config),
  ];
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
 * Render the page from the build-baked data and wire the theme toggle. There
 * is no runtime GitHub fetch: the build bake plus the nightly rebuild is the
 * single source, so every number on the page agrees with every other.
 */
export function mountApp(options: MountOptions): void {
  const { root, config, activity, theme } = options;

  root.classList.add("app");
  root.replaceChildren(...renderPage(config, activity));

  theme.init();
  const toggle = root.querySelector<HTMLButtonElement>('[data-testid="theme-toggle"]');
  if (toggle) {
    theme.bindToggle(toggle);
  }
}
