import type { SiteConfig } from "./types.js";
import { generatedPosts } from "./posts.generated.js";
import { generatedTools } from "./tools.generated.js";

// The single source of hand-authored content and settings for the homepage.
// Edit values here to change what the page says — the render layer never
// hard-codes copy. Placeholders from the design handoff are marked below and
// should be swapped for Charlie's real content over time.
export const siteConfig: SiteConfig = {
  identity: {
    brand: "charliecrane",
    brandTld: ".dev",
    email: "hello@charliecrane.dev",
    githubUrl: "https://github.com/Charlie-C-1266",
  },
  seo: {
    title: "Charlie Crane",
    siteName: "Charlie Crane",
    description:
      "Charlie Crane — Bristol-based senior test engineer. Test automation, CI/CD and DevOps: " +
      "the tools I'm using, the projects I'm working on and the occasional write-up.",
    siteUrl: "https://charliecrane.dev",
    image: {
      path: "/og.png",
      alt: "Charlie Crane — senior test engineer. Test automation, CI/CD and DevOps.",
      width: 1200,
      height: 630,
      type: "image/png",
    },
    locale: "en_GB",
    person: { name: "Charlie Crane", jobTitle: "Senior Test Engineer" },
  },
  // Small fixed strings that head or label the sections. Everything the page
  // says lives in this file — edit here to reword a section label, panel title
  // or button. (Decorative glyphs like the blinking cursor stay in the render
  // layer; see UiLabels in types.ts.)
  ui: {
    contactCta: "Get in touch",
    themeToggle: { toDark: "Switch to dark mode", toLight: "Switch to light mode" },
    menu: "Menu",
    sectionLabels: {
      about: "~/about",
      tools: "~/tools",
      activity: "~/activity",
      writing: "~/writing",
    },
    writingEmpty: "coming soon",
  },
  // Keep these in the order their sections appear on the page (an e2e test
  // checks this against the rendered layout).
  nav: [
    { label: "Tools", href: "#tools" },
    { label: "Activity", href: "#activity" },
    { label: "Writing", href: "#writing" },
  ],
  socials: [
    { label: "GitHub", shortLabel: "GitHub", href: "https://github.com/Charlie-C-1266", icon: "github" },
    {
      label: "LinkedIn",
      shortLabel: "LinkedIn",
      href: "https://www.linkedin.com/in/charlie2706/",
      icon: "linkedin",
    },
    {
      label: "Portfolio & CV",
      shortLabel: "Portfolio",
      href: "https://charlie-c-1266.github.io/my-portfolio/",
      icon: "portfolio",
    },
  ],
  hero: {
    eyebrow: "Senior Test Engineer · Test Automation & DevOps · Bristol, UK",
    eyebrowShort: "Senior Test Engineer · Bristol, UK",
    title: "I write tests that run themselves",
    // Rendered after the title in the accent colour.
    titleStop: ".",
  },
  // About band. One short paragraph plus a few labelled highlights; career
  // history and the CV live on the portfolio (linked from socials).
  about: {
    lead:
      "I'm Charlie — a Bristol-based senior test engineer. This is where I share the tools " +
      "I'm using, the projects I'm working on and the occasional write-up.",
    highlights: [
      {
        term: "Focus",
        detail: "Test automation, CI/CD and DevOps — shift-left quality from commit to production.",
      },
      {
        term: "Toolbox",
        detail: "Playwright, pytest, GitHub Actions, TypeScript, Python, observability.",
      },
      { term: "Current Projects", detail: "PiLedger & Home Automation Tools" },
    ],
  },
  // Tools band. The tool list itself is curated in content/tools.json
  // (validated and generated at build, see scripts/tools.mjs).
  tools: {
    intro: "What I'm reaching for most right now",
    items: generatedTools,
    languageCaption: "Share of code across repos I've pushed to since {month}",
  },
  // Activity band. The numbers, calendar and commits are baked from GitHub at
  // build (src/github-activity.generated.ts); the filter repos are curated in
  // content/activity-repos.json.
  activity: {
    live: "Live from GitHub",
    contributions: " contributions in the last year",
    separator: " · ",
    publicRepos: " public repos",
    statusIdle: "Hover a day for detail",
    legendLess: "less",
    legendMore: "more",
    allRepos: "All repos",
    filterLabel: "Filter commits by repo",
    viewAll: "View all on GitHub ↗",
  },
  // Generated from content/blog/*.md at build time (see scripts/blog.mjs).
  // Empty until a post exists — the writing section then shows "coming soon".
  posts: generatedPosts,
  footer: {
    title: "Let's automate the boring bits.",
    email: "hello@charliecrane.dev",
    credit: "Charlie Crane · Bristol",
  },
};
