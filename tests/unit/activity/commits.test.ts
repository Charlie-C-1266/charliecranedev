import { describe, expect, it } from "vitest";
import { ALL_REPOS_LIMIT, REPO_LIMIT, selectCommits } from "../../../src/activity/commits.js";
import { repoCommit } from "../helpers.js";

const day = (n: number): string => `2026-11-${String(n).padStart(2, "0")}T12:00:00Z`;
const commits = [
  ...Array.from({ length: 12 }, (_, i) => repoCommit("PiLedger", `p${i}`, day(i + 1))),
  ...Array.from({ length: 3 }, (_, i) => repoCommit("site", `s${i}`, day(i + 20))),
];

describe("selectCommits", () => {
  it("shows the newest six across every repo for All repos", () => {
    const all = selectCommits(commits, null);
    expect(all).toHaveLength(ALL_REPOS_LIMIT);
    expect(all.map((c) => c.shortSha)).toEqual(["s2", "s1", "s0", "p11", "p10", "p9"]);
  });

  it("shows a repo's own commits, newest first, up to ten", () => {
    const pi = selectCommits(commits, "PiLedger");
    expect(pi).toHaveLength(REPO_LIMIT);
    expect(pi.every((c) => c.repo === "PiLedger")).toBe(true);
    expect(pi[0]?.shortSha).toBe("p11");
    expect(selectCommits(commits, "site")).toHaveLength(3);
  });

  it("is empty for a repo with no commits, and never mutates its input", () => {
    const shuffled = [commits[0]!, commits[14]!];
    expect(selectCommits(shuffled, "nope")).toEqual([]);
    expect(selectCommits(shuffled, null).map((c) => c.shortSha)).toEqual(["s2", "p0"]);
    expect(shuffled.map((c) => c.shortSha)).toEqual(["p0", "s2"]);
  });
});
