import type { ActivityData, SiteConfig } from "../types.js";
import { renderCommitList } from "./git-log.js";
import { renderGitHubPanel } from "./github-panel.js";
import { renderSection } from "./shell.js";

/** Activity (`~/activity`): the commit list and the GitHub panel, inside the section shell. */
export function renderActivity(config: SiteConfig, data: ActivityData): HTMLElement {
  return renderSection({
    id: "activity",
    label: config.ui.sectionLabels.activity,
    content: [renderCommitList(data.commits), renderGitHubPanel(data.github, config.ui)],
  });
}
