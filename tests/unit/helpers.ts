// Shared fakes for the unit suite: in-memory Storage, a stub MediaQueryList,
// a controllable fetch and small activity fixtures — so every module can be
// tested without touching a real browser API or the network.

import type { RepoCommit } from "../../src/github/activity-types.js";
import type { ActivityData } from "../../src/types.js";

/** A minimal in-memory implementation of the Storage interface. */
export class MemoryStorage implements Storage {
  private readonly map = new Map<string, string>();

  get length(): number {
    return this.map.size;
  }

  clear(): void {
    this.map.clear();
  }

  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }

  key(index: number): string | null {
    return [...this.map.keys()][index] ?? null;
  }

  removeItem(key: string): void {
    this.map.delete(key);
  }

  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

/** A Storage whose every access throws — models Safari private mode. */
export const throwingStorage: Storage = {
  get length(): number {
    throw new Error("storage blocked");
  },
  clear(): void {
    throw new Error("storage blocked");
  },
  getItem(): string | null {
    throw new Error("storage blocked");
  },
  key(): string | null {
    throw new Error("storage blocked");
  },
  removeItem(): void {
    throw new Error("storage blocked");
  },
  setItem(): void {
    throw new Error("storage blocked");
  },
};

/** A stub `(prefers-color-scheme: dark)` query with a fixed `matches`. */
export function fakeMedia(matches: boolean): MediaQueryList {
  return { matches, media: "(prefers-color-scheme: dark)" } as unknown as MediaQueryList;
}

/** Build a fake Response exposing only the fields the GitHub client reads. */
export function jsonResponse<T>(data: T, init: { ok?: boolean; status?: number } = {}): Response {
  return {
    ok: init.ok ?? true,
    status: init.status ?? 200,
    json: async (): Promise<T> => data,
  } as unknown as Response;
}

/** A fetch that returns a fixed response (or one chosen per requested URL). */
export function fakeFetch(response: Response | ((url: string) => Response)): typeof fetch {
  return (async (input: RequestInfo | URL): Promise<Response> => {
    const url = typeof input === "string" ? input : input.toString();
    return typeof response === "function" ? response(url) : response;
  }) as unknown as typeof fetch;
}

/** A commit from one of the filter repos, newest-first ordering decided by `dateIso`. */
export function repoCommit(repo: string, sha: string, dateIso: string, message = `change ${sha}`): RepoCommit {
  return {
    repo,
    sha: sha.padEnd(40, "0"),
    shortSha: sha.slice(0, 6),
    message,
    dateIso,
    url: `https://github.com/me/${repo}/commit/${sha}`,
  };
}

/**
 * Small, fixed activity data: two partial weeks (Thu 10 – Sat 12 Dec, then
 * Sun 13 – Mon 14 Dec 2026), and commits across two repos.
 */
export function activityFixture(overrides: Partial<ActivityData> = {}): ActivityData {
  return {
    repos: ["PiLedger", "site"],
    commits: [
      repoCommit("site", "aaaaaa1", "2026-12-14T10:00:00Z", "Fix the hero\n"),
      repoCommit("PiLedger", "bbbbbb2", "2026-12-13T10:00:00Z", "Add budgets"),
      repoCommit("PiLedger", "cccccc3", "2026-12-01T10:00:00Z"),
    ],
    weeks: [
      [
        { date: "2026-12-10", count: 0, level: 0 },
        { date: "2026-12-11", count: 1, level: 1 },
        { date: "2026-12-12", count: 4, level: 2 },
      ],
      [
        { date: "2026-12-13", count: 6, level: 2 },
        { date: "2026-12-14", count: 25, level: 4 },
      ],
    ],
    contributionTotal: 1152,
    publicRepoCount: 11,
    profileUrl: "https://github.com/me",
    languages: [{ name: "TypeScript", percent: 100 }],
    languageSince: "2026-06-17",
    ...overrides,
  };
}
