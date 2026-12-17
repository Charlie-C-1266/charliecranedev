// Build-time GitHub activity bake. Writes REAL activity into
// src/github-activity.generated.ts so the page never ships fabricated data; a
// nightly scheduled rebuild (.github/workflows/refresh-github-activity.yml)
// keeps it current.
//
// What is baked:
//   - commits from the curated filter repos (content/activity-repos.json),
//     ≤10 per repo, bots skipped, merged newest first;
//   - the full last-year contribution calendar + total (GraphQL, token only);
//   - the public repo count and profile URL;
//   - language shares across own, public, non-fork repos pushed in the last
//     6 months (TypeScript / Python / CSS / Other).
//
// This module holds pure, unit-tested shaping functions plus thin network
// fetchers; scripts/build-github-activity.mjs is the I/O shell. Any fetch
// failure keeps the last committed file (see planBake), so a rate limit or an
// outage never blocks a build and never bakes partial or invented numbers.

const SHORT_SHA_LENGTH = 6;
/** Commits kept per filter repo (the brief's cap). */
export const COMMITS_PER_REPO = 10;
/** Weeks flattened into the legacy `contributionCells` strip. */
const LEGACY_WEEK_COUNT = 15;
/** Commits in the legacy `recentCommits` feed (the "All repos" view). */
const LEGACY_COMMIT_LIMIT = 6;
/** Repos listed when computing language shares. */
const LANGUAGE_REPO_PAGE = 50;
/** How far back a push still counts towards the language bar. */
const LANGUAGE_WINDOW_MONTHS = 6;
/** The named language-bar segments, in display order; everything else is "Other". */
export const NAMED_LANGUAGES = ["TypeScript", "Python", "CSS"];

/** First line of a commit message (git-log --oneline style). */
function firstLine(message) {
  const newline = message.indexOf("\n");
  return newline === -1 ? message : message.slice(0, newline);
}

/** Prefer `GITHUB_TOKEN` (the brief's name), fall back to `GH_CONTRIB_TOKEN` (set on Vercel). Blank means unset. */
export function resolveToken(env) {
  return env.GITHUB_TOKEN || env.GH_CONTRIB_TOKEN || undefined;
}

// ---------------------------------------------------------------------------
// Commits
// ---------------------------------------------------------------------------

/** A GitHub App / bot account login, e.g. `dependabot[bot]`, `github-actions[bot]`. */
const BOT_LOGIN = /\[bot\]$/i;
/** A bot's commit email, e.g. `github-stats[bot]@jstrieb.github.io`. */
const BOT_EMAIL = /\[bot\]@/i;

/**
 * True when a `/commits` REST item was authored by automation rather than a
 * person. Judged on the commit's *author* identity, never its message:
 *   - a linked bot account → `author.type === "Bot"` / a `[bot]` login suffix
 *     (Dependabot, github-actions, Renovate…);
 *   - a bot with no linked account (`author: null`, e.g. a scheduled action
 *     committing as `github-stats[bot]@…`) → a `[bot]` in the commit email.
 * The committer is deliberately ignored: a human's PR squash-merged through the
 * web UI is committed by `web-flow`, and that work belongs in the feed.
 */
export function isAutomatedCommit(item) {
  if (item.author?.type === "Bot") return true;
  if (BOT_LOGIN.test(item.author?.login ?? "")) return true;
  return BOT_EMAIL.test(item.commit.author?.email ?? "");
}

/**
 * Map a repo's `/commits` REST response to lightweight commit records, dropping
 * merge commits (2+ parents) for a clean `git log --no-merges` style feed, and
 * automated commits so dependency bumps and generated-file churn never crowd
 * out real work.
 */
export function mapRestCommits(restCommits) {
  const mapped = [];
  for (const item of restCommits) {
    if ((item.parents?.length ?? 0) > 1) continue; // skip merge commits
    if (isAutomatedCommit(item)) continue; // skip bot commits
    mapped.push({
      sha: item.sha,
      message: firstLine(item.commit.message),
      dateIso: item.commit.author?.date ?? item.commit.committer?.date,
      url: item.html_url,
    });
  }
  return mapped;
}

const newestFirst = (a, b) => b.dateIso.localeCompare(a.dateIso);

/** One filter repo's `/commits` response → its human commits, newest first, capped at `cap`. */
export function toRepoCommits(repo, restCommits, cap = COMMITS_PER_REPO) {
  return mapRestCommits(restCommits)
    .filter((c) => c.dateIso)
    .sort(newestFirst)
    .slice(0, cap)
    .map((c) => ({
      repo,
      sha: c.sha,
      shortSha: c.sha.slice(0, SHORT_SHA_LENGTH),
      message: c.message,
      dateIso: c.dateIso,
      url: c.url,
    }));
}

/**
 * Merge per-repo commit lists into one newest-first list, de-duplicated by SHA.
 * The ISO timestamp is baked verbatim: the page formats the relative age
 * against the visitor's clock, so an old build shows an honest old age.
 */
export function mergeRepoCommits(perRepo) {
  const seen = new Set();
  return perRepo
    .flat()
    .filter((c) => !seen.has(c.sha) && seen.add(c.sha))
    .sort(newestFirst);
}

/** Legacy `Commit[]` feed (src/types.ts shape) for the current renderers: the newest `limit` merged commits. */
export function legacyRecentCommits(repoCommits, limit = LEGACY_COMMIT_LIMIT) {
  return repoCommits.slice(0, limit).map((c) => ({
    hash: c.shortSha,
    message: c.message,
    dateIso: c.dateIso,
    url: c.url,
  }));
}

// ---------------------------------------------------------------------------
// Contribution calendar
// ---------------------------------------------------------------------------

/** Heat level from a day's count: 0 → 0, 1–3 → 1, 4–9 → 2, 10–19 → 3, 20+ → 4. */
export function contributionLevel(count) {
  if (count >= 20) return 4;
  if (count >= 10) return 3;
  if (count >= 4) return 2;
  if (count >= 1) return 1;
  return 0;
}

/** GraphQL calendar weeks → `{date, count, level}` columns, keeping the Sunday-first week structure. */
export function toContributionWeeks(weeks) {
  return weeks.map((week) =>
    week.contributionDays.map((day) => ({
      date: day.date,
      count: day.contributionCount,
      level: contributionLevel(day.contributionCount),
    })),
  );
}

/** Legacy `ContributionCell[]` strip for the current renderers: the last `weekCount` weeks, flattened. */
export function legacyContributionCells(weeks, weekCount = LEGACY_WEEK_COUNT) {
  return weeks
    .slice(-weekCount)
    .flat()
    .map((day) => ({ level: day.level, count: day.count, date: day.date }));
}

// ---------------------------------------------------------------------------
// Languages
// ---------------------------------------------------------------------------

/** The date `months` calendar months before `now` (UTC), as `YYYY-MM-DD`. */
export function monthsBefore(now, months) {
  const cutoff = new Date(now.getTime());
  cutoff.setUTCMonth(cutoff.getUTCMonth() - months);
  return cutoff.toISOString().slice(0, 10);
}

/**
 * Repos that count towards the language bar: own, public, non-fork,
 * non-archived and pushed on or after `cutoff` (`YYYY-MM-DD`). Public only,
 * even on an authenticated build, so private code never shapes the page.
 */
export function selectLanguageRepos(repos, cutoff) {
  return repos
    .filter((r) => !r.fork && !r.archived && !r.private && (r.pushed_at ?? "") >= cutoff)
    .map((r) => r.full_name);
}

/** Sum several `/languages` responses ({language: bytes}) into one total per language. */
export function sumLanguageBytes(perRepo) {
  const totals = {};
  for (const languages of perRepo) {
    for (const [name, bytes] of Object.entries(languages)) {
      totals[name] = (totals[name] ?? 0) + bytes;
    }
  }
  return totals;
}

/**
 * Byte totals → TypeScript / Python / CSS / Other shares to 1 decimal place
 * that sum to exactly 100.0 (largest-remainder method over tenths of a
 * percent; ties go to the earlier segment). No bytes → `[]`, never a made-up bar.
 */
export function languageShares(totals) {
  const buckets = [...NAMED_LANGUAGES, "Other"].map((name) => ({ name, bytes: 0 }));
  for (const [name, bytes] of Object.entries(totals)) {
    const index = NAMED_LANGUAGES.indexOf(name);
    buckets[index === -1 ? buckets.length - 1 : index].bytes += bytes;
  }
  const total = buckets.reduce((sum, b) => sum + b.bytes, 0);
  if (total <= 0) return [];

  const UNITS = 1000; // tenths of a percent
  const exact = buckets.map((b) => (b.bytes * UNITS) / total);
  const units = exact.map(Math.floor);
  let left = UNITS - units.reduce((sum, u) => sum + u, 0);
  const byRemainder = exact
    .map((value, index) => ({ index, remainder: value - units[index] }))
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (const { index } of byRemainder) {
    if (left <= 0) break;
    units[index] += 1;
    left -= 1;
  }
  return buckets.map((b, i) => ({ name: b.name, percent: units[i] / 10 }));
}

// ---------------------------------------------------------------------------
// Network (thin)
// ---------------------------------------------------------------------------

const CONTRIBUTIONS_QUERY = `query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount } }
      }
    }
  }
}`;

/** A tiny GitHub client over an injectable `fetch`. Every call throws on a non-2xx or GraphQL error. */
export function createGitHubClient(options = {}) {
  const fetchImpl = options.fetch ?? fetch;
  const base = options.baseUrl ?? "https://api.github.com";
  const graphqlUrl = options.graphqlUrl ?? `${base}/graphql`;
  const headers = { Accept: "application/vnd.github+json", "User-Agent": "testingcharlie-build" };
  if (options.token) headers.Authorization = `bearer ${options.token}`;

  return {
    async rest(path) {
      const res = await fetchImpl(`${base}${path}`, { headers });
      if (!res.ok) throw new Error(`GitHub REST ${path} → ${res.status}`);
      return res.json();
    },
    async graphql(query, variables) {
      const res = await fetchImpl(graphqlUrl, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ query, variables }),
      });
      if (!res.ok) throw new Error(`GitHub GraphQL → ${res.status}`);
      const body = await res.json();
      if (body.errors) throw new Error(`GitHub GraphQL errors: ${JSON.stringify(body.errors)}`);
      return body.data;
    },
  };
}

/**
 * Fetch everything the page shows. All-or-nothing: any failed request rejects,
 * so the caller keeps the committed file rather than bake a partial picture.
 * Without a token the calendar is skipped (GraphQL needs auth) and comes back empty.
 */
export async function fetchActivity(login, options) {
  const { repos, now, token } = options;
  const client = createGitHubClient(options);
  const user = encodeURIComponent(login);
  const since = monthsBefore(now, LANGUAGE_WINDOW_MONTHS);

  const [profile, perRepo, languageRepos, calendar] = await Promise.all([
    client.rest(`/users/${user}`),
    Promise.all(
      repos.map((repo) =>
        client
          .rest(`/repos/${user}/${encodeURIComponent(repo)}/commits?per_page=${COMMITS_PER_REPO}`)
          .then((rest) => toRepoCommits(repo, rest)),
      ),
    ),
    client.rest(`/users/${user}/repos?sort=pushed&per_page=${LANGUAGE_REPO_PAGE}`),
    token
      ? client
          .graphql(CONTRIBUTIONS_QUERY, { login })
          .then((data) => data.user.contributionsCollection.contributionCalendar)
      : Promise.resolve({ totalContributions: 0, weeks: [] }),
  ]);

  const languages = await Promise.all(
    selectLanguageRepos(languageRepos, since).map((fullName) => client.rest(`/repos/${fullName}/languages`)),
  );

  return {
    activityRepos: [...repos],
    repoCommits: mergeRepoCommits(perRepo),
    contributionWeeks: toContributionWeeks(calendar.weeks),
    contributionTotal: calendar.totalContributions,
    publicRepoCount: profile.public_repos,
    profileUrl: profile.html_url,
    languageShares: languageShares(sumLanguageBytes(languages)),
    languageSince: since,
    generatedAt: now.toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Fallback decision + output
// ---------------------------------------------------------------------------

/** True when a committed generated module already holds a real (token-populated) calendar. */
export function committedHasCalendar(source) {
  return /contributionWeeks: ContributionWeek\[\] = \[\s*\n/.test(source ?? "");
}

/**
 * Decide what the bake does. Never throws:
 *   - no token but a real calendar is committed → keep it (don't trade a real
 *     calendar for an empty one just to refresh commits);
 *   - the fetch fails for any reason → keep the committed file;
 *   - otherwise → write the freshly fetched data.
 * Returns `{ action: "keep", reason }` or `{ action: "write", data }`.
 */
export async function planBake({ token, committedSource, fetchData }) {
  if (!token && committedHasCalendar(committedSource)) {
    return { action: "keep", reason: "no GitHub token and a real calendar is already committed" };
  }
  try {
    return { action: "write", data: await fetchData(token) };
  } catch (error) {
    return { action: "keep", reason: `GitHub fetch failed (${error instanceof Error ? error.message : error})` };
  }
}

const rows = (items) => (items.length ? `\n${items.map((item) => `  ${JSON.stringify(item)},`).join("\n")}\n` : "");

/** Serialise baked activity into the TypeScript module the page imports. */
export function renderManifest(data) {
  return `// @generated by scripts/build-github-activity.mjs — do not edit by hand.
// Real GitHub activity, baked at build time and refreshed by the nightly
// rebuild. The calendar needs a token (GITHUB_TOKEN or GH_CONTRIB_TOKEN); it is
// empty without one, never invented. A failed fetch keeps the last committed file.
import type { ContributionWeek, LanguageShare, RepoCommit } from "./github/activity-types.js";
import type { Commit, ContributionCell } from "./types.js";

/** The curated repo filter, in display order (the UI adds "All repos" first). */
export const activityRepos: string[] = ${JSON.stringify(data.activityRepos)};

/** Human commits from the filter repos (≤${COMMITS_PER_REPO} each), merged newest first. */
export const repoCommits: RepoCommit[] = [${rows(data.repoCommits)}];

/** The last year's contribution calendar: one Sunday-first column per week. */
export const contributionWeeks: ContributionWeek[] = [${rows(data.contributionWeeks)}];

/** Contributions in the last year (0 without a build token). */
export const contributionTotal = ${data.contributionTotal};

/** Public repository count. */
export const publicRepoCount = ${data.publicRepoCount};

/** Canonical GitHub profile URL. */
export const profileUrl = ${JSON.stringify(data.profileUrl)};

/** Share of code across public, non-fork repos pushed since \`languageSince\` (sums to 100; empty if none). */
export const languageShares: LanguageShare[] = [${rows(data.languageShares)}];

/** Cutoff for the language bar (\`YYYY-MM-DD\`, 6 months before the bake). */
export const languageSince = ${JSON.stringify(data.languageSince)};

/** When this data was baked (ISO). */
export const generatedAt = ${JSON.stringify(data.generatedAt)};

// --- Legacy shims for the current renderers (via src/seed.ts); removed when the UI switches over. ---

/** @deprecated The newest ${LEGACY_COMMIT_LIMIT} of \`repoCommits\`, in the old \`Commit\` shape. */
export const recentCommits: Commit[] = [${rows(legacyRecentCommits(data.repoCommits))}];

/** @deprecated The last ${LEGACY_WEEK_COUNT} weeks of \`contributionWeeks\`, flattened. */
export const contributionCells: ContributionCell[] = [${rows(legacyContributionCells(data.contributionWeeks))}];
`;
}
