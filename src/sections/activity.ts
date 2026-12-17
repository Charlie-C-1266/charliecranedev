import { formatCount } from "../activity/calendar.js";
import { selectCommits } from "../activity/commits.js";
import { el, externalLink } from "../dom.js";
import type { ActivityContent, ActivityData } from "../types.js";
import { fillCommitList, renderCommitList } from "./commit-list.js";
import { renderContributionCalendar } from "./contribution-calendar.js";
import { renderRepoFilter } from "./repo-filter.js";
import { renderSection } from "./shell.js";

/** The label column's aside: a small accent dot and "Live from GitHub". */
export function renderLive(content: ActivityContent): HTMLElement {
  return el("p", {
    class: "section__intro activity__live",
    children: [el("span", { class: "activity__dot", attrs: { "aria-hidden": "true" } }), content.live],
  });
}

/**
 * "**1,152** contributions in the last year · **11** public repos". Without a
 * baked calendar (a tokenless build) only the repo count is shown, never a
 * misleading zero.
 */
export function renderHeadline(data: ActivityData, content: ActivityContent): HTMLElement {
  const repos = [el("strong", { text: formatCount(data.publicRepoCount) }), content.publicRepos];
  const contributions =
    data.weeks.length > 0
      ? [el("strong", { text: formatCount(data.contributionTotal) }), content.contributions, content.separator]
      : [];
  return el("p", {
    class: "activity__headline",
    attrs: { "data-testid": "activity-headline" },
    children: [...contributions, ...repos],
  });
}

/**
 * Activity (`~/activity`): the headline and status, the calendar, the repo
 * filter and the commit list it drives, then the profile link.
 */
export function renderActivity(
  data: ActivityData,
  content: ActivityContent,
  label: string,
  now: Date = new Date(),
): HTMLElement {
  const status = el("p", {
    class: "activity__status",
    text: content.statusIdle,
    attrs: { "aria-live": "polite", "data-testid": "contribution-status" },
  });
  const hasCalendar = data.weeks.length > 0;
  const head = el("div", {
    class: "activity__head",
    children: [renderHeadline(data, content), ...(hasCalendar ? [status] : [])],
  });
  const calendar = hasCalendar ? [renderContributionCalendar(data.weeks, data.contributionTotal, status, content)] : [];

  const list = renderCommitList(selectCommits(data.commits, null), now);
  const filter = renderRepoFilter(data.repos, { allRepos: content.allRepos, groupLabel: content.filterLabel }, (repo) =>
    fillCommitList(list, selectCommits(data.commits, repo), now),
  );

  return renderSection({
    id: "activity",
    label,
    aside: [renderLive(content)],
    content: [head, ...calendar, filter, list, externalLink(data.profileUrl, "activity__all", [content.viewAll])],
  });
}
