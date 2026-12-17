import { el } from "../dom.js";

/** Labels for the filter: the "All repos" chip and the group's accessible name. */
export interface RepoFilterLabels {
  allRepos: string;
  groupLabel: string;
}

/** One filter chip. `repo` is null for "All repos". */
export function renderChip(label: string, repo: string | null, pressed: boolean): HTMLButtonElement {
  return el("button", {
    class: "repo-filter__chip",
    text: label,
    attrs: { type: "button", "aria-pressed": String(pressed) },
    dataset: { repo: repo ?? "" },
  });
}

/**
 * The repo filter: "All repos" (pressed to start) then each curated repo, as
 * toggle buttons with `aria-pressed`. Clicking a chip presses it alone and
 * calls `onSelect` with its repo (null for "All repos"). The selection logic
 * itself is the pure selectCommits (src/activity/commits.ts).
 */
export function renderRepoFilter(
  repos: string[],
  labels: RepoFilterLabels,
  onSelect: (repo: string | null) => void,
): HTMLElement {
  const chips = [renderChip(labels.allRepos, null, true), ...repos.map((repo) => renderChip(repo, repo, false))];
  for (const chip of chips) {
    chip.addEventListener("click", () => {
      for (const other of chips) {
        other.setAttribute("aria-pressed", String(other === chip));
      }
      onSelect(chip.dataset.repo || null);
    });
  }
  return el("div", {
    class: "repo-filter",
    attrs: { role: "group", "aria-label": labels.groupLabel, "data-testid": "repo-filter" },
    children: chips,
  });
}
