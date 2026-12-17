import {
  activityRepos,
  contributionTotal,
  contributionWeeks,
  languageShares,
  languageSince,
  profileUrl,
  publicRepoCount,
  repoCommits,
} from "./github-activity.generated.js";
import type { ActivityData } from "./types.js";

// The Tools language bar's and the Activity section's data. These values are
// REAL: baked from the GitHub API at build time (see scripts/github.mjs) and
// refreshed by the nightly rebuild. Nothing is fetched in the browser. The
// calendar is populated only when the build has a token (empty otherwise, so
// the page shows the repo count, never a fabricated grid).
export const seedActivity: ActivityData = {
  repos: activityRepos,
  commits: repoCommits,
  weeks: contributionWeeks,
  contributionTotal,
  publicRepoCount,
  profileUrl,
  languages: languageShares,
  languageSince,
};
