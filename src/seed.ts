import { siteConfig } from "./config.js";
import {
  contributionCells,
  contributionTotal,
  languageShares,
  languageSince,
  profileUrl,
  publicRepoCount,
  recentCommits,
} from "./github-activity.generated.js";
import type { ActivityData, GitHubSummary } from "./types.js";

// The activity section's data. These values are REAL — baked from the GitHub
// API at build time (see scripts/github.mjs) and refreshed by the nightly
// rebuild. Nothing is fetched in the browser. The contribution calendar is
// populated only when the build has a token (empty otherwise, so the panel
// shows repos, never a fabricated grid).

/** GitHub panel summary, from build-baked real data. */
export const seedGitHub: GitHubSummary = {
  handle: siteConfig.identity.githubHandle,
  profileUrl,
  contributions: contributionCells,
  contributionCount: contributionTotal,
  repoCount: publicRepoCount,
};

/** The complete data for the activity section. */
export const seedActivity: ActivityData = {
  commits: recentCommits,
  github: seedGitHub,
  languages: languageShares,
  languageSince,
};
