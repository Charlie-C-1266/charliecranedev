import { describe, expect, it } from "vitest";
// Pure helpers of the build-time GitHub activity engine (plain ESM, run by Node
// in the build pipeline, never shipped to the browser).
import {
  COMMITS_PER_REPO,
  contributionLevel,
  isAutomatedCommit,
  languageShares,
  legacyContributionCells,
  legacyRecentCommits,
  mapRestCommits,
  mergeRepoCommits,
  monthsBefore,
  selectLanguageRepos,
  sumLanguageBytes,
  toContributionWeeks,
  toRepoCommits,
} from "../../scripts/github.mjs";

type RestAuthor = { login?: string; type?: string } | null;

/** A `/commits` REST item carrying only the fields the build reads. */
function restCommit(sha: string, message: string, date: string, author: RestAuthor = null, email = "dev@example.com") {
  return {
    sha,
    html_url: `https://github.com/a/r/commit/${sha}`,
    parents: [{}],
    author,
    commit: { message, author: { date, email } },
  };
}

const DATE = "2026-10-15T20:21:51Z";
const OWNER: RestAuthor = { login: "Charlie-C-1266", type: "User" };
const DEPENDABOT: RestAuthor = { login: "dependabot[bot]", type: "Bot" };

describe("mapRestCommits", () => {
  const rest = [
    {
      sha: "aaaaaa11",
      html_url: "https://github.com/a/r/commit/aaaaaa11",
      parents: [{}],
      commit: { message: "feat: thing\n\nbody", author: { date: "2026-07-10T00:00:00Z" } },
    },
    {
      sha: "merge999",
      html_url: "https://github.com/a/r/commit/merge999",
      parents: [{}, {}], // merge commit → dropped
      commit: { message: "Merge pull request #1", author: { date: "2026-07-11T00:00:00Z" } },
    },
  ];

  it("keeps the first message line and drops merge commits", () => {
    const mapped = mapRestCommits(rest);
    expect(mapped).toHaveLength(1);
    expect(mapped[0]).toMatchObject({ sha: "aaaaaa11", message: "feat: thing", dateIso: "2026-07-10T00:00:00Z" });
  });

  it("drops automated commits and keeps the human ones in order", () => {
    const mapped = mapRestCommits([
      restCommit("bump0001", "build(deps): Bump qs and express (#49)", DATE, DEPENDABOT),
      restCommit("real0001", "Add a quick toggle (#179)", DATE, OWNER),
      restCommit("gen00001", "Update generated files", DATE, null, "github-stats[bot]@jstrieb.github.io"),
      restCommit("real0002", "Fix the hero copy", DATE, OWNER),
    ]);
    expect(mapped.map((c: { sha: string }) => c.sha)).toEqual(["real0001", "real0002"]);
  });
});

describe("isAutomatedCommit", () => {
  it.each([
    [
      "a linked bot account (Dependabot)",
      restCommit(
        "d1",
        "build(deps): Bump qs (#49)",
        DATE,
        DEPENDABOT,
        "49699333+dependabot[bot]@users.noreply.github.com",
      ),
    ],
    [
      "a [bot] login even when the account type is missing",
      restCommit("r1", "chore: update", DATE, { login: "renovate[bot]" }),
    ],
    [
      "a Bot account type even without a [bot] login",
      restCommit("b1", "sync", DATE, { login: "some-app", type: "Bot" }),
    ],
    [
      "an unlinked bot known only by its [bot] email",
      restCommit("g1", "Update generated files", DATE, null, "github-stats[bot]@jstrieb.github.io"),
    ],
    [
      "github-actions committing from its noreply address",
      restCommit("a1", "chore: refresh", DATE, null, "41898282+github-actions[bot]@users.noreply.github.com"),
    ],
  ])("flags %s", (_label, item) => {
    expect(isAutomatedCommit(item)).toBe(true);
  });

  it.each([
    ["the profile owner's own commit", restCommit("c1", "Add a quick toggle (#179)", DATE, OWNER, "me@example.com")],
    [
      "a commit authored through an assistant's account",
      restCommit(
        "c2",
        "Add Python dev container template",
        DATE,
        { login: "claude", type: "User" },
        "noreply@anthropic.com",
      ),
    ],
    [
      "a human commit from an email not linked to any account",
      restCommit("c3", "Updates", DATE, null, "me@example.com"),
    ],
    [
      "a human commit whose message reads like a bot's",
      restCommit("c4", "build(deps): Bump vitest by hand", DATE, OWNER),
    ],
  ])("keeps %s", (_label, item) => {
    expect(isAutomatedCommit(item)).toBe(false);
  });

  it("judges the author, not the committer (bots that commit human work keep it)", () => {
    const item = {
      ...restCommit("c5", "Rebased feature", DATE, OWNER),
      committer: { login: "github-actions[bot]", type: "Bot" },
    };
    expect(isAutomatedCommit(item)).toBe(false);
  });

  it("treats a commit with no author identity at all as human", () => {
    expect(isAutomatedCommit({ sha: "x", parents: [{}], commit: { message: "initial" } })).toBe(false);
  });
});

describe("toRepoCommits", () => {
  const SHA = "0123456789abcdef0123456789abcdef01234567";

  it("keeps the full SHA, derives the 6-char short form and tags the repo", () => {
    const [commit] = toRepoCommits("PiLedger", [restCommit(SHA, "Fix it\n\nbody", DATE, OWNER)]);
    expect(commit).toEqual({
      repo: "PiLedger",
      sha: SHA,
      shortSha: "012345",
      message: "Fix it",
      dateIso: DATE,
      url: `https://github.com/a/r/commit/${SHA}`,
    });
  });

  it("skips bot commits and sorts newest first", () => {
    const commits = toRepoCommits("site", [
      restCommit("old", "older", "2026-10-01T00:00:00Z", OWNER),
      restCommit("bot", "bump", "2026-10-03T00:00:00Z", DEPENDABOT),
      restCommit("new", "newer", "2026-10-02T00:00:00Z", OWNER),
    ]);
    expect(commits.map((c: { sha: string }) => c.sha)).toEqual(["new", "old"]);
  });

  it("drops commits with no date", () => {
    const undated = { sha: "nodate", html_url: "u", parents: [{}], author: OWNER, commit: { message: "x" } };
    expect(toRepoCommits("site", [undated])).toEqual([]);
  });

  it(`caps each repo at ${COMMITS_PER_REPO} commits, keeping the newest`, () => {
    const many = Array.from({ length: 14 }, (_, i) =>
      restCommit(
        `c${String(i).padStart(2, "0")}`,
        `change ${i}`,
        `2026-10-${String(i + 1).padStart(2, "0")}T00:00:00Z`,
        OWNER,
      ),
    );
    const commits = toRepoCommits("site", many);
    expect(commits).toHaveLength(10);
    expect(commits[0]?.sha).toBe("c13");
    expect(commits[9]?.sha).toBe("c04");
    expect(toRepoCommits("site", many, 3)).toHaveLength(3);
  });
});

describe("mergeRepoCommits", () => {
  const commit = (repo: string, sha: string, dateIso: string) => ({
    repo,
    sha,
    shortSha: sha.slice(0, 6),
    message: sha,
    dateIso,
    url: sha,
  });

  it("merges repos into one newest-first list and de-duplicates by SHA", () => {
    const merged = mergeRepoCommits([
      [commit("a", "a2", "2026-10-05T00:00:00Z"), commit("a", "a1", "2026-10-01T00:00:00Z")],
      [commit("b", "b1", "2026-10-03T00:00:00Z"), commit("b", "a2", "2026-10-05T00:00:00Z")],
      [],
    ]);
    expect(merged.map((c: { sha: string }) => c.sha)).toEqual(["a2", "b1", "a1"]);
  });

  it("keeps every repo's commits so a filter can show its full list", () => {
    const perRepo = ["a", "b"].map((repo) =>
      Array.from({ length: 10 }, (_, i) => commit(repo, `${repo}${i}`, `2026-10-${String(i + 10)}T00:00:00Z`)),
    );
    const merged = mergeRepoCommits(perRepo);
    expect(merged).toHaveLength(20);
    expect(merged.filter((c: { repo: string }) => c.repo === "b")).toHaveLength(10);
  });

  it("feeds the legacy Commit[] shim with the newest six", () => {
    const merged = mergeRepoCommits([
      Array.from({ length: 8 }, (_, i) => commit("a", `sha00${i}xyz`, `2026-10-0${i + 1}T00:00:00Z`)),
    ]);
    const legacy = legacyRecentCommits(merged);
    expect(legacy).toHaveLength(6);
    expect(legacy[0]).toEqual({
      hash: "sha007",
      message: "sha007xyz",
      dateIso: "2026-10-08T00:00:00Z",
      url: "sha007xyz",
    });
    expect(legacyRecentCommits(merged, 2)).toHaveLength(2);
  });
});

describe("contributionLevel", () => {
  it.each([
    [0, 0],
    [1, 1],
    [3, 1],
    [4, 2],
    [9, 2],
    [10, 3],
    [19, 3],
    [20, 4],
    [250, 4],
  ])("maps %i contributions to level %i", (count, level) => {
    expect(contributionLevel(count)).toBe(level);
  });
});

describe("toContributionWeeks", () => {
  const graphqlWeeks = [
    // A partial first week (the calendar starts mid-week).
    {
      contributionDays: [
        { date: "2025-12-19", contributionCount: 2 },
        { date: "2025-12-20", contributionCount: 0 },
      ],
    },
    {
      contributionDays: Array.from({ length: 7 }, (_, i) => ({
        date: `2025-12-${21 + i}`,
        contributionCount: i * 4,
      })),
    },
  ];

  it("keeps the Sunday-first week structure with count-derived levels", () => {
    const weeks = toContributionWeeks(graphqlWeeks);
    expect(weeks).toHaveLength(2);
    expect(weeks[0]).toEqual([
      { date: "2025-12-19", count: 2, level: 1 },
      { date: "2025-12-20", count: 0, level: 0 },
    ]);
    expect(weeks[1].map((d: { level: number }) => d.level)).toEqual([0, 2, 2, 3, 3, 4, 4]);
    expect(weeks[1][0].date).toBe("2025-12-21");
  });

  it("flattens the last N weeks into the legacy cell strip", () => {
    const weeks = toContributionWeeks(graphqlWeeks);
    expect(legacyContributionCells(weeks, 1)).toHaveLength(7);
    expect(legacyContributionCells(weeks)).toHaveLength(9);
    expect(legacyContributionCells(weeks)[0]).toEqual({ level: 1, count: 2, date: "2025-12-19" });
  });
});

describe("monthsBefore", () => {
  it("steps back calendar months in UTC", () => {
    expect(monthsBefore(new Date("2026-12-17T06:17:00Z"), 6)).toBe("2026-06-17");
    expect(monthsBefore(new Date("2026-03-15T00:00:00Z"), 6)).toBe("2025-09-15");
  });
});

describe("selectLanguageRepos", () => {
  const repo = (full_name: string, pushed_at: string, extra: Record<string, unknown> = {}) => ({
    full_name,
    pushed_at,
    fork: false,
    archived: false,
    private: false,
    ...extra,
  });

  it("keeps own, public, non-fork, non-archived repos pushed on or after the cutoff", () => {
    const repos = [
      repo("me/fresh", "2026-12-01T00:00:00Z"),
      repo("me/edge", "2026-06-17T00:00:01Z"),
      repo("me/stale", "2026-06-16T23:59:59Z"),
      repo("me/fork", "2026-12-01T00:00:00Z", { fork: true }),
      repo("me/archived", "2026-12-01T00:00:00Z", { archived: true }),
      repo("me/secret", "2026-12-01T00:00:00Z", { private: true }),
      { full_name: "me/never-pushed", fork: false, archived: false, private: false, pushed_at: null },
    ];
    expect(selectLanguageRepos(repos, "2026-06-17")).toEqual(["me/fresh", "me/edge"]);
  });
});

describe("sumLanguageBytes", () => {
  it("adds bytes per language across repos", () => {
    expect(sumLanguageBytes([{ TypeScript: 10, CSS: 2 }, { TypeScript: 5, Python: 7 }, {}])).toEqual({
      TypeScript: 15,
      CSS: 2,
      Python: 7,
    });
  });

  it("is empty for no repos", () => {
    expect(sumLanguageBytes([])).toEqual({});
  });
});

describe("languageShares", () => {
  const total = (shares: { percent: number }[]) => Math.round(shares.reduce((sum, s) => sum + s.percent * 10, 0));

  it("returns no bar for empty input or zero bytes", () => {
    expect(languageShares({})).toEqual([]);
    expect(languageShares({ TypeScript: 0 })).toEqual([]);
  });

  it("gives a single language 100%", () => {
    expect(languageShares({ Python: 1234 })).toEqual([
      { name: "TypeScript", percent: 0 },
      { name: "Python", percent: 100 },
      { name: "CSS", percent: 0 },
      { name: "Other", percent: 0 },
    ]);
  });

  it("groups every other language into Other, in a fixed order", () => {
    const shares = languageShares({ Shell: 100, HTML: 300, TypeScript: 400, Dockerfile: 200 });
    expect(shares).toEqual([
      { name: "TypeScript", percent: 40 },
      { name: "Python", percent: 0 },
      { name: "CSS", percent: 0 },
      { name: "Other", percent: 60 },
    ]);
  });

  it("hands the leftover tenths to the largest remainders so thirds sum to 100.0", () => {
    // Each is 33.333…%; one tenth is left over and goes to the first on a tie.
    const shares = languageShares({ TypeScript: 1, Python: 1, CSS: 1 });
    expect(shares.map((s: { percent: number }) => s.percent)).toEqual([33.4, 33.3, 33.3, 0]);
    expect(total(shares)).toBe(1000);
  });

  it("rounds up the largest remainder rather than the largest share", () => {
    // Exact: 66.66…, 16.68…, 16.64…, 0 → floors 66.6/16.6/16.6 = 99.8; the two biggest remainders win.
    const shares = languageShares({ TypeScript: 66_666, Python: 16_683, CSS: 16_651 });
    expect(shares.map((s: { percent: number }) => s.percent)).toEqual([66.7, 16.7, 16.6, 0]);
    expect(total(shares)).toBe(1000);
  });

  it.each([
    [{ TypeScript: 465, Python: 429, CSS: 69, Rust: 37 }],
    [{ TypeScript: 7, Python: 11, CSS: 13, Go: 17 }],
    [{ TypeScript: 1, Python: 999_999 }],
    [{ TypeScript: 123_457, Python: 98_765, CSS: 5_432, HTML: 1_111, Shell: 999 }],
  ])("always sums to exactly 100.0 (%o)", (bytes) => {
    const shares = languageShares(bytes);
    expect(total(shares)).toBe(1000);
    for (const share of shares) {
      expect(Math.round(share.percent * 10)).toBeCloseTo(share.percent * 10, 9);
    }
  });
});
