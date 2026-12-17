// Entry point for the static blog pages (loaded as `dist/blog-main.js`): it
// renders the shared site header into the page's placeholder and wires the
// theme toggle and menu. Like main.ts, it's only composition; the logic lives
// in app.ts and is unit-tested there.

import { mountHeader } from "./app.js";
import { siteConfig } from "./config.js";
import { ThemeController } from "./theme.js";
import { createThemeReveal } from "./theme-reveal.js";

const mount = document.getElementById("site-header");
if (mount) {
  const theme = new ThemeController({ labels: siteConfig.ui.themeToggle, reveal: createThemeReveal(window) });
  mountHeader(mount, siteConfig, theme);
}
