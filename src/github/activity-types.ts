// Shapes of the GitHub activity baked at build time by scripts/github.mjs into
// src/github-activity.generated.ts. The generated module is the single source of
// the Tools language bar and the Activity section (calendar, repo filter,
// commit list); the nightly rebuild keeps it current.

/** Heat level of one calendar day, derived from its count: 0, 1–3, 4–9, 10–19, 20+. */
export type ContributionLevel = 0 | 1 | 2 | 3 | 4;

/** One day of the contribution calendar. */
export interface ContributionDay {
  /** Calendar date, `YYYY-MM-DD`. */
  date: string;
  /** Contributions that day. */
  count: number;
  level: ContributionLevel;
}

/** One calendar column: up to seven days, Sunday first (the first and last weeks may be partial). */
export type ContributionWeek = ContributionDay[];

/** A commit from one of the curated filter repos. */
export interface RepoCommit {
  /** Repo name without the owner, e.g. `PiLedger`. */
  repo: string;
  /** Full 40-character SHA. */
  sha: string;
  /** The first 6 characters of the SHA. */
  shortSha: string;
  /** First line of the commit message. */
  message: string;
  /** Authorship time, ISO 8601. Relative time is formatted at render. */
  dateIso: string;
  /** The commit on GitHub. */
  url: string;
}

/** A segment of the language bar. Always these four, in this order. */
export type LanguageName = "TypeScript" | "Python" | "CSS" | "Other";

/** Share of code bytes, to 1 decimal place; a bar's shares sum to exactly 100. */
export interface LanguageShare {
  name: LanguageName;
  percent: number;
}
