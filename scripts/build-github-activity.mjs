// Write src/github-activity.generated.ts from live GitHub data.
//
// Runs BEFORE tsc (the page imports the generated module). Resilient by design:
// any network/token failure leaves the last committed file untouched and exits
// 0, so a build is never blocked by a rate limit or an outage (see planBake).
//
// The token is read as GITHUB_TOKEN, falling back to GH_CONTRIB_TOKEN (the name
// already set in the Vercel project's Environment Variables). Locally, put it
// in `.env` or run `GITHUB_TOKEN=xxx npm run build:site`. Use a read-only PAT:
// it is a build secret and never ships. The curated filter repos live in
// content/activity-repos.json.

import { existsSync, readFileSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fetchActivity, planBake, renderManifest, resolveToken } from "./github.mjs";

/** Minimal .env loader (no dependency): fills process.env for KEY=VALUE lines. */
function loadDotEnv() {
  const path = join(process.cwd(), ".env");
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    if (!(key in process.env)) {
      process.env[key] = trimmed
        .slice(eq + 1)
        .trim()
        .replace(/^["']|["']$/g, "");
    }
  }
}

loadDotEnv();
const LOGIN = "Charlie-C-1266";
const target = join(process.cwd(), "src", "github-activity.generated.ts");
const repos = JSON.parse(readFileSync(join(process.cwd(), "content", "activity-repos.json"), "utf8"));
const token = resolveToken(process.env);

const plan = await planBake({
  token,
  committedSource: existsSync(target) ? readFileSync(target, "utf8") : "",
  fetchData: (t) => fetchActivity(LOGIN, { token: t, repos, now: new Date() }),
});

if (plan.action === "keep") {
  console.warn(`⚠ Skipping GitHub activity bake: ${plan.reason}. Keeping the committed file.`);
} else {
  const { data } = plan;
  await writeFile(target, renderManifest(data));
  const languages = data.languageShares.map((l) => `${l.name} ${l.percent}%`).join(", ") || "none";
  console.log(
    `Baked GitHub activity → src/github-activity.generated.ts (${data.repoCommits.length} commits, ` +
      `${data.contributionTotal} contributions over ${data.contributionWeeks.length} weeks, ` +
      `${data.publicRepoCount} public repos, languages since ${data.languageSince}: ${languages})`,
  );
  if (!token) console.warn("ℹ No GitHub token set; the contribution calendar is empty.");
}
