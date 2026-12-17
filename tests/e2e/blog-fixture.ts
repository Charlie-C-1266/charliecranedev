import { join } from "node:path";
import type { Page } from "@playwright/test";

// No post is published at the moment, so the shipped bundle has no post page to
// test. Rather than publish one, render a test-only Markdown post through the
// same pipeline the build uses (loadPosts → renderPostPage / renderBlogIndex)
// and serve it from the real server's origin via page.route. The page's CSS,
// fonts, scripts and inline theme boot are all the real built files.

/** Where the post page is served from. */
export const FIXTURE_POST_URL = "/blog/e2e-fixture";
/** A /blog index that lists the fixture, served beside the real (empty) one. */
export const FIXTURE_INDEX_URL = "/blog/e2e-fixture-index";
/** The fixture post's title, as authored in its frontmatter. */
export const FIXTURE_TITLE = "E2E fixture: a post that is never published";

const FIXTURE_DIR = join(process.cwd(), "tests", "fixtures", "blog");

interface FixturePages {
  post: string;
  index: string;
}

let rendered: Promise<FixturePages> | undefined;

/**
 * Render the fixture once per worker. The imports are lazy because
 * Playwright loads spec files before its webServer has run the build, and the
 * built site config lives in dist/.
 */
function renderFixturePages(): Promise<FixturePages> {
  rendered ??= (async () => {
    const [{ loadPosts, renderPostPage, renderBlogIndex }, { resolveSeo }, { siteConfig }] = await Promise.all([
      import("../../scripts/blog.mjs"),
      import("../../scripts/seo.mjs"),
      import("../../dist/config.js"),
    ]);
    const posts = await loadPosts(FIXTURE_DIR, { includeDrafts: false });
    const post = posts[0];
    if (!post) {
      throw new Error(`No fixture post found in ${FIXTURE_DIR}`);
    }
    const site = resolveSeo(siteConfig);
    const fixture = { ...post, url: FIXTURE_POST_URL };
    return { post: renderPostPage(fixture, site), index: renderBlogIndex([fixture], site) };
  })();
  return rendered;
}

/** Serve the fixture post and fixture index on `page`. */
export async function serveBlogFixture(page: Page): Promise<void> {
  const pages = await renderFixturePages();
  const html = { "content-type": "text/html; charset=utf-8" };
  await page.route(`**${FIXTURE_POST_URL}`, (route) => route.fulfill({ status: 200, headers: html, body: pages.post }));
  await page.route(`**${FIXTURE_INDEX_URL}`, (route) =>
    route.fulfill({ status: 200, headers: html, body: pages.index }),
  );
}
