import { el, linkTo } from "../dom.js";
import { relativeTime } from "../time.js";
import type { Commit } from "../types.js";

/**
 * A single commit row: short hash · message · relative time. The age is
 * derived from the commit's ISO timestamp against `now` on every render, so the
 * displayed age stays honest however long ago the page was built.
 *
 * The link is named by its visible text (WCAG 2.5.3 Label in Name), not an
 * aria-label. The plain spaces keep that name readable ("a1f9c2 ci: fix flake
 * 2h ago" rather than "a1f9c2ci: fix flake2h ago"); the grid row collapses
 * them, so they don't change the layout.
 */
export function renderCommitRow(commit: Commit, now: Date = new Date()): HTMLElement {
  const age = relativeTime(new Date(commit.dateIso), now);
  const children = [
    el("span", { class: "commit__hash", text: commit.hash }),
    " ",
    el("span", { class: "commit__msg", text: commit.message }),
    " ",
    el("span", { class: "commit__time", text: age }),
  ];
  return linkTo(commit.url ?? "#", "commit", children);
}

/** The commit list: one row per commit. */
export function renderCommitList(commits: Commit[], now: Date = new Date()): HTMLElement {
  return el("div", {
    class: "commit-list",
    attrs: { "data-testid": "commit-list" },
    children: commits.map((commit) => renderCommitRow(commit, now)),
  });
}
