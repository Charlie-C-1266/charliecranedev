// Entry point for index.html (loaded as `dist/main.js`). This is the thin
// composition root: it constructs the real dependencies and hands them to
// mountApp. All the interesting logic lives in the injectable modules it wires
// together, which is where the tests point.

import { mountApp } from "./app.js";
import { siteConfig } from "./config.js";
import { createErrorReporter, installGlobalHandlers, type ReportingWindow } from "./reporting.js";
import { seedActivity } from "./seed.js";
import { ThemeController } from "./theme.js";
import { createThemeReveal } from "./theme-reveal.js";

const reportError = createErrorReporter(window as unknown as ReportingWindow);
installGlobalHandlers(window as unknown as ReportingWindow, reportError);

const root = document.getElementById("app");
if (root) {
  const theme = new ThemeController({ labels: siteConfig.ui.themeToggle, reveal: createThemeReveal(window) });
  mountApp({ root, config: siteConfig, activity: seedActivity, theme });
}
