import { describe, expect, it } from "vitest";
// The network shell and fallback decision of the build-time GitHub bake
// (scripts/github.mjs), driven through an injected fetch.
import {
  committedHasCalendar,
  createGitHubClient,
  fetchActivity,
  planBake,
  renderManifest,
  resolveToken,
} from "../../scripts/github.mjs";

const NOW = new Date("2026-12-17T06:17:00Z");
const BASE = "https://api.test";
const REPOS = ["PiLedger", "site"];

const human = { login: "me", type: "User" };
const bot = { login: "dependabot[bot]", type: "Bot" };

function restCommit(sha: string, date: string, author: unknown = human) {
  return {
    sha,
    html_url: `https://github.com/me/x/commit/${sha}`,
    parents: [{}],
    author,
    commit: { message: sha, author: { date } },
  };
}

/** Fixture responses keyed by path (REST) or `graphql`. */
function fixtures(): Record<string, unknown> {
  return {
    "/users/me": { html_url: "https://github.com/me", public_repos: 11 },
    "/repos/me/PiLedger/commits?per_page=10": [
      restCommit("pi-new-000000", "2026-12-03T00:00:00Z"),
      restCommit("pi-bump-00000", "2026-12-04T00:00:00Z", bot),
      restCommit("pi-old-000000", "2026-11-01T00:00:00Z"),
    ],
    "/repos/me/site/commits?per_page=10": [restCommit("site-0000000", "2026-12-10T00:00:00Z")],
    "/users/me/repos?sort=pushed&per_page=50": [
      { full_name: "me/PiLedger", pushed_at: "2026-12-03T00:00:00Z", fork: false, archived: false, private: false },
      { full_name: "me/old", pushed_at: "2026-01-01T00:00:00Z", fork: false, archived: false, private: false },
      { full_name: "me/fork", pushed_at: "2026-12-01T00:00:00Z", fork: true, archived: false, private: false },
    ],
    "/repos/me/PiLedger/languages": { TypeScript: 600, Python: 300, Shell: 100 },
    graphql: {
      data: {
        user: {
          contributionsCollection: {
            contributionCalendar: {
              totalContributions: 25,
              weeks: [{ contributionDays: [{ date: "2026-12-13", contributionCount: 25 }] }],
            },
          },
        },
      },
    },
  };
}

type Call = { url: string; init: { method?: string; headers?: Record<string, string>; body?: string } };

/** A fetch serving fixtures, recording every call; `fail` makes matching URLs return a 500. */
function fakeFetch(data = fixtures(), fail?: (url: string) => boolean) {
  const calls: Call[] = [];
  const fetchImpl = (async (url: string, init: Call["init"] = {}) => {
    calls.push({ url, init });
    const key = url.endsWith("/graphql") ? "graphql" : url.slice(BASE.length);
    if (fail?.(url) || !(key in data)) return { ok: false, status: fail ? 500 : 404, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => data[key] };
  }) as unknown as typeof fetch;
  return { fetchImpl, calls };
}

const fetchOptions = (fetchImpl: typeof fetch, token?: string) => ({
  fetch: fetchImpl,
  baseUrl: BASE,
  token,
  repos: REPOS,
  now: NOW,
});

describe("resolveToken", () => {
  it("prefers GITHUB_TOKEN, falls back to GH_CONTRIB_TOKEN, treats blanks as unset", () => {
    expect(resolveToken({ GITHUB_TOKEN: "a", GH_CONTRIB_TOKEN: "b" })).toBe("a");
    expect(resolveToken({ GH_CONTRIB_TOKEN: "b" })).toBe("b");
    expect(resolveToken({ GITHUB_TOKEN: "", GH_CONTRIB_TOKEN: "b" })).toBe("b");
    expect(resolveToken({ GITHUB_TOKEN: "", GH_CONTRIB_TOKEN: "" })).toBeUndefined();
    expect(resolveToken({})).toBeUndefined();
  });
});

describe("fetchActivity", () => {
  it("bakes commits, calendar, repo count and language shares from live responses", async () => {
    const { fetchImpl } = fakeFetch();
    const data = await fetchActivity("me", fetchOptions(fetchImpl, "pat"));

    expect(data.activityRepos).toEqual(REPOS);
    expect(data.repoCommits.map((c: { sha: string; repo: string }) => `${c.repo}:${c.sha}`)).toEqual([
      "site:site-0000000",
      "PiLedger:pi-new-000000",
      "PiLedger:pi-old-000000",
    ]);
    expect(data.contributionTotal).toBe(25);
    expect(data.contributionWeeks).toEqual([[{ date: "2026-12-13", count: 25, level: 4 }]]);
    expect(data.publicRepoCount).toBe(11);
    expect(data.profileUrl).toBe("https://github.com/me");
    expect(data.languageSince).toBe("2026-06-17");
    expect(data.languageShares).toEqual([
      { name: "TypeScript", percent: 60 },
      { name: "Python", percent: 30 },
      { name: "CSS", percent: 0 },
      { name: "Other", percent: 10 },
    ]);
    expect(data.generatedAt).toBe(NOW.toISOString());
  });

  it("reads only stale-filtered, non-fork repos' languages and authenticates every call", async () => {
    const { fetchImpl, calls } = fakeFetch();
    await fetchActivity("me", fetchOptions(fetchImpl, "pat"));

    const languageCalls = calls.filter((c) => c.url.endsWith("/languages")).map((c) => c.url);
    expect(languageCalls).toEqual([`${BASE}/repos/me/PiLedger/languages`]);
    for (const call of calls) expect(call.init.headers?.Authorization).toBe("bearer pat");
    const graphql = calls.find((c) => c.url.endsWith("/graphql"));
    expect(graphql?.init.method).toBe("POST");
    expect(JSON.parse(graphql?.init.body ?? "{}").variables).toEqual({ login: "me" });
    expect(calls.some((c) => c.url.includes("/events"))).toBe(false);
  });

  it("skips GraphQL without a token and bakes an empty calendar, never a fake one", async () => {
    const { fetchImpl, calls } = fakeFetch();
    const data = await fetchActivity("me", fetchOptions(fetchImpl));

    expect(calls.some((c) => c.url.endsWith("/graphql"))).toBe(false);
    for (const call of calls) expect(call.init.headers?.Authorization).toBeUndefined();
    expect(data.contributionWeeks).toEqual([]);
    expect(data.contributionTotal).toBe(0);
  });

  it.each([
    ["the user profile", (url: string) => url.endsWith("/users/me")],
    ["one filter repo's commits", (url: string) => url.includes("/site/commits")],
    ["the repo list", (url: string) => url.includes("/repos?sort=pushed")],
    ["a languages call", (url: string) => url.endsWith("/languages")],
    ["the GraphQL calendar", (url: string) => url.endsWith("/graphql")],
  ])("rejects when %s fails", async (_label, fail) => {
    const { fetchImpl } = fakeFetch(fixtures(), fail);
    await expect(fetchActivity("me", fetchOptions(fetchImpl, "pat"))).rejects.toThrow(/500/);
  });
});

describe("createGitHubClient", () => {
  it("surfaces GraphQL errors returned with a 200", async () => {
    const data = { ...fixtures(), graphql: { errors: [{ message: "Bad credentials" }] } };
    const { fetchImpl } = fakeFetch(data);
    const client = createGitHubClient({ fetch: fetchImpl, baseUrl: BASE, token: "pat" });
    await expect(client.graphql("query { viewer { login } }", {})).rejects.toThrow(/Bad credentials/);
  });

  it("defaults to the public GitHub API", async () => {
    const calls: string[] = [];
    const fetchImpl = (async (url: string) => {
      calls.push(url);
      return { ok: true, status: 200, json: async () => ({ data: {} }) };
    }) as unknown as typeof fetch;
    const client = createGitHubClient({ fetch: fetchImpl });
    await client.rest("/users/me");
    await client.graphql("query {}", {});
    expect(calls).toEqual(["https://api.github.com/users/me", "https://api.github.com/graphql"]);
  });
});

describe("planBake", () => {
  const baked = renderManifest({
    activityRepos: REPOS,
    repoCommits: [],
    contributionWeeks: [[{ date: "2026-12-13", count: 1, level: 1 }]],
    contributionTotal: 1,
    publicRepoCount: 1,
    profileUrl: "https://github.com/me",
    languageShares: [],
    languageSince: "2026-06-17",
    generatedAt: NOW.toISOString(),
  });

  it("writes fresh data when the fetch succeeds", async () => {
    const { fetchImpl } = fakeFetch();
    const plan = await planBake({
      token: "pat",
      committedSource: baked,
      fetchData: (token: string) => fetchActivity("me", fetchOptions(fetchImpl, token)),
    });
    expect(plan.action).toBe("write");
    expect(plan.data?.publicRepoCount).toBe(11);
  });

  it("keeps the committed file when any fetch fails", async () => {
    const { fetchImpl } = fakeFetch(fixtures(), (url) => url.endsWith("/graphql"));
    const plan = await planBake({
      token: "pat",
      committedSource: baked,
      fetchData: (token: string) => fetchActivity("me", fetchOptions(fetchImpl, token)),
    });
    expect(plan).toEqual({ action: "keep", reason: "GitHub fetch failed (GitHub GraphQL → 500)" });
  });

  it("keeps the committed file when the network itself throws", async () => {
    const plan = await planBake({
      token: "pat",
      committedSource: "",
      fetchData: async () => {
        throw "offline";
      },
    });
    expect(plan).toEqual({ action: "keep", reason: "GitHub fetch failed (offline)" });
  });

  it("keeps a committed real calendar rather than fetch without a token", async () => {
    let fetched = false;
    const plan = await planBake({
      token: undefined,
      committedSource: baked,
      fetchData: async () => {
        fetched = true;
        return {};
      },
    });
    expect(plan.action).toBe("keep");
    expect(plan.reason).toMatch(/no GitHub token/);
    expect(fetched).toBe(false);
  });

  it("bakes public data without a token when no calendar is committed yet", async () => {
    const { fetchImpl } = fakeFetch();
    const plan = await planBake({
      token: undefined,
      committedSource: undefined,
      fetchData: (token: string) => fetchActivity("me", fetchOptions(fetchImpl, token)),
    });
    expect(plan.action).toBe("write");
    expect(plan.data?.contributionWeeks).toEqual([]);
  });
});

describe("committedHasCalendar", () => {
  it("is true only for a module with at least one baked week", () => {
    expect(committedHasCalendar("export const contributionWeeks: ContributionWeek[] = [\n  [],\n];")).toBe(true);
    expect(committedHasCalendar("export const contributionWeeks: ContributionWeek[] = [];")).toBe(false);
    expect(committedHasCalendar("")).toBe(false);
    expect(committedHasCalendar(undefined)).toBe(false);
  });
});

describe("renderManifest", () => {
  const commit = (i: number) => ({
    repo: "site",
    sha: `${i}`.repeat(40),
    shortSha: `${i}`.repeat(6),
    message: `change ${i}`,
    dateIso: `2026-12-0${i}T00:00:00Z`,
    url: `https://github.com/me/site/commit/${i}`,
  });
  const weeks = Array.from({ length: 20 }, (_, w) => [{ date: `w${w}`, count: w, level: 1 }]);
  const source = renderManifest({
    activityRepos: REPOS,
    repoCommits: [9, 8, 7, 6, 5, 4, 3, 2].map(commit),
    contributionWeeks: weeks,
    contributionTotal: 190,
    publicRepoCount: 11,
    profileUrl: "https://github.com/me",
    languageShares: [{ name: "TypeScript", percent: 100 }],
    languageSince: "2026-06-17",
    generatedAt: NOW.toISOString(),
  });

  it("emits the new typed exports", () => {
    expect(source).toContain('export const activityRepos: string[] = ["PiLedger","site"];');
    expect(source).toContain("export const repoCommits: RepoCommit[] = [\n");
    expect(source).toContain('  [{"date":"w0","count":0,"level":1}],');
    expect(source).toContain("export const contributionTotal = 190;");
    expect(source).toContain("export const publicRepoCount = 11;");
    expect(source).toContain(
      'export const languageShares: LanguageShare[] = [\n  {"name":"TypeScript","percent":100},\n];',
    );
    expect(source).toContain('export const languageSince = "2026-06-17";');
    expect(source).toContain(`export const generatedAt = "${NOW.toISOString()}";`);
    expect(committedHasCalendar(source)).toBe(true);
  });

  it("keeps the legacy shims: the newest six commits and the last 15 weeks, flattened", () => {
    const recent = source.slice(source.indexOf("recentCommits"), source.indexOf("contributionCells"));
    expect(recent.match(/"hash":/g)).toHaveLength(6);
    expect(recent).toContain('{"hash":"999999","message":"change 9"');
    const cells = source.slice(source.indexOf("contributionCells"));
    expect(cells.match(/"level":/g)).toHaveLength(15);
    expect(cells).toContain('{"level":1,"count":5,"date":"w5"}');
    expect(cells).not.toContain('"date":"w4"');
  });

  it("writes empty arrays inline", () => {
    const empty = renderManifest({
      activityRepos: [],
      repoCommits: [],
      contributionWeeks: [],
      contributionTotal: 0,
      publicRepoCount: 0,
      profileUrl: "https://github.com/me",
      languageShares: [],
      languageSince: "2026-06-17",
      generatedAt: NOW.toISOString(),
    });
    expect(empty).toContain("export const repoCommits: RepoCommit[] = [];");
    expect(empty).toContain("export const contributionCells: ContributionCell[] = [];");
    expect(committedHasCalendar(empty)).toBe(false);
  });
});
