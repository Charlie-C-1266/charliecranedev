import { el, externalLink } from "../dom.js";
import type { RepoCommit } from "../github/activity-types.js";
import { relativeTime } from "../time.js";

/**
 * One commit row: a single link to the commit on GitHub holding the short SHA,
 * the message's first line and "repo · relative time". It is named by that
 * visible text (WCAG 2.5.3), and the plain spaces keep the name readable. The
 * age is computed against `now` at render, never baked.
 */
export function renderCommitRow(commit: RepoCommit, now: Date): HTMLLIElement {
  const age = relativeTime(new Date(commit.dateIso), now);
  const link = externalLink(commit.url, "commit", [
    el("span", { class: "commit__sha", text: commit.shortSha }),
    " ",
    el("span", { class: "commit__msg", text: commit.message }),
    " ",
    el("span", { class: "commit__meta", text: `${commit.repo} · ${age}` }),
  ]);
  return el("li", { class: "commit-list__item", children: [link] });
}

/** Replace the list's rows with `commits`. */
export function fillCommitList(list: HTMLElement, commits: RepoCommit[], now: Date): void {
  list.replaceChildren(...commits.map((commit) => renderCommitRow(commit, now)));
}

/** The commit list (no dividers between rows). */
export function renderCommitList(commits: RepoCommit[], now: Date): HTMLUListElement {
  const list = el("ul", { class: "commit-list", attrs: { "data-testid": "commit-list" } });
  fillCommitList(list, commits, now);
  return list;
}
