import { describe, expect, it } from "vitest";
import * as baked from "../../src/github-activity.generated.js";
import { seedActivity } from "../../src/seed.js";

// The seed is build-baked real data (scripts/github.mjs), so these assert
// structure and provenance rather than specific values.
describe("seed data", () => {
  it("passes the bake straight through", () => {
    expect(seedActivity).toEqual({
      repos: baked.activityRepos,
      commits: baked.repoCommits,
      weeks: baked.contributionWeeks,
      contributionTotal: baked.contributionTotal,
      publicRepoCount: baked.publicRepoCount,
      profileUrl: baked.profileUrl,
      languages: baked.languageShares,
      languageSince: baked.languageSince,
    });
  });

  it("every baked commit is well-formed and from a filter repo", () => {
    for (const commit of seedActivity.commits) {
      expect(commit.shortSha).toMatch(/^[0-9a-f]{6}$/);
      expect(commit.sha.startsWith(commit.shortSha)).toBe(true);
      expect(commit.message.length).toBeGreaterThan(0);
      expect(commit.url).toMatch(/^https:\/\/github\.com\//);
      expect(seedActivity.repos).toContain(commit.repo);
    }
  });

  it("carries non-negative figures and a dated language window", () => {
    expect(seedActivity.contributionTotal).toBeGreaterThanOrEqual(0);
    expect(seedActivity.publicRepoCount).toBeGreaterThanOrEqual(0);
    expect(seedActivity.languageSince).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("no longer exports the legacy shims", () => {
    expect("recentCommits" in baked).toBe(false);
    expect("contributionCells" in baked).toBe(false);
  });
});
