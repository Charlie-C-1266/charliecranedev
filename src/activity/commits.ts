// Pure commit selection for the Activity repo filter.

import type { RepoCommit } from "../github/activity-types.js";

/** Commits shown for "All repos": the newest across every filter repo. */
export const ALL_REPOS_LIMIT = 6;
/** Commits shown for one repo (the bake keeps at most this many per repo). */
export const REPO_LIMIT = 10;

/**
 * The commits to list for a filter: `null` ("All repos") gives the newest
 * {@link ALL_REPOS_LIMIT} overall; a repo name gives that repo's newest
 * {@link REPO_LIMIT}. Always newest first; the input is never mutated.
 */
export function selectCommits(commits: readonly RepoCommit[], repo: string | null): RepoCommit[] {
  const newestFirst = [...commits].sort((a, b) => b.dateIso.localeCompare(a.dateIso));
  if (repo === null) {
    return newestFirst.slice(0, ALL_REPOS_LIMIT);
  }
  return newestFirst.filter((commit) => commit.repo === repo).slice(0, REPO_LIMIT);
}
