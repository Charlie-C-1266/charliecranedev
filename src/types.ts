// Domain model for the site. These are compile-time-only shapes: `tsc` erases
// the file when emitting JavaScript. Everything the UI renders is described
// here, so a typo in the data or a render function is caught before it ships.

import type { ContributionWeek, LanguageShare, RepoCommit } from "./github/activity-types.js";

/** The only piece of persistent UI state. */
export type Theme = "light" | "dark";

/** A link shown in the nav or elsewhere. */
export interface NavItem {
  label: string;
  href: string;
}

/** Which icon a social link shows in the header. */
export type SocialIcon = "github" | "linkedin" | "portfolio";

/** A social link (GitHub, LinkedIn, Portfolio & CV). */
export interface SocialLink {
  /** Full name, the header icon's aria-label and title, e.g. "Portfolio & CV". */
  label: string;
  /** Visible text in the footer, e.g. "Portfolio". */
  shortLabel: string;
  href: string;
  icon: SocialIcon;
}

/** Site identity and outbound links / settings the owner edits by hand. */
export interface Identity {
  /** Brand text, e.g. "charliecrane". */
  brand: string;
  /** Top-level domain suffix rendered faint, e.g. ".dev". */
  brandTld: string;
  /** Primary contact address (used for all `mailto:` links). */
  email: string;
  /** Public GitHub profile URL. */
  githubUrl: string;
}

/** Hero editorial content. */
export interface HeroContent {
  /** Mono line above the headline. */
  eyebrow: string;
  /** Shorter eyebrow for narrow (mobile) viewports. */
  eyebrowShort: string;
  /** Headline text without its trailing full stop. */
  title: string;
  /** Trailing full stop, rendered separately in the accent colour. */
  titleStop: string;
}

/** A curated tool, linked to its official site (content/tools.json). */
export interface Tool {
  /** Display name, e.g. "Playwright". */
  name: string;
  /** The tool's official site (https). */
  url: string;
}

/** Tools section copy and the curated tool list. */
export interface ToolsContent {
  /** Short intro under the section label. */
  intro: string;
  /** The tools, in display order (generated from content/tools.json). */
  items: Tool[];
  /**
   * Caption under the language bar. `{month}` is replaced with the month the
   * bar's window starts, from the baked `languageSince`.
   */
  languageCaption: string;
}

/** Activity section copy. The figures themselves come from {@link ActivityData}. */
export interface ActivityContent {
  /** Beside the accent dot in the label column, e.g. "Live from GitHub". */
  live: string;
  /** After the bold contribution total, e.g. " contributions in the last year". */
  contributions: string;
  /** Between the two headline figures, e.g. " · ". */
  separator: string;
  /** After the bold repo count, e.g. " public repos". */
  publicRepos: string;
  /** The status line when no day is hovered or focused, e.g. "Hover a day for detail". */
  statusIdle: string;
  /** Calendar legend ends, e.g. "less" and "more". */
  legendLess: string;
  legendMore: string;
  /** The first filter button, e.g. "All repos". */
  allRepos: string;
  /** The filter group's accessible name, e.g. "Filter commits by repo". */
  filterLabel: string;
  /** The profile link under the commit list, e.g. "View all on GitHub ↗". */
  viewAll: string;
}

/** A single labelled highlight row in the About section (term → detail). */
export interface AboutHighlight {
  /** Short mono label for the row, e.g. "Focus", "Experience", "Open to". */
  term: string;
  /** The highlight itself, e.g. "Test automation, CI/CD and DevOps". */
  detail: string;
}

/**
 * About section: a short bio paragraph plus a few labelled highlights
 * (focus, toolbox, current projects).
 */
export interface AboutContent {
  /** The bio paragraph. */
  lead: string;
  /** Labelled highlights shown alongside the paragraph. */
  highlights: AboutHighlight[];
}

/** A writing entry. */
export interface Post {
  title: string;
  blurb: string;
  /** Human date, e.g. "Feb 2026". */
  date: string;
  /** Reading time, e.g. "6 min". */
  readingTime: string;
  url: string;
}

/** Footer CTA. */
export interface FooterContent {
  /** Footer headline. */
  title: string;
  email: string;
  /** Bottom-row credit after "© {year} ", e.g. "Charlie Crane · Bristol". */
  credit: string;
}

/** The theme toggle's aria-label in each state; each names the action a click performs. */
export interface ThemeToggleLabels {
  /** Used in light mode, e.g. "Switch to dark mode". */
  toDark: string;
  /** Used in dark mode, e.g. "Switch to light mode". */
  toLight: string;
}

/**
 * The small fixed strings — section labels, panel titles, button labels — that
 * aren't part of a content list above but are still real, visible on-page copy.
 * They live here so every word the site renders is editable in this one file.
 *
 * Purely decorative glyphs (the blinking `_` cursors, the traffic-light dots)
 * stay in the render layer, and so do the invisible ARIA labels — those are
 * structural accessibility semantics rather than copy an author would want to
 * reword.
 */
export interface UiLabels {
  /** Header contact button, e.g. "Get in touch". */
  contactCta: string;
  /** Theme-toggle labels; each names the action a click performs. */
  themeToggle: ThemeToggleLabels;
  /** The mobile menu button's aria-label, e.g. "Menu". */
  menu: string;
  /** The quiet mono `~/section` label that heads each section. */
  sectionLabels: {
    /** About section, e.g. "~/about". */
    about: string;
    /** Tools section, e.g. "~/tools". */
    tools: string;
    /** Activity section, e.g. "~/activity". */
    activity: string;
    /** Writing section, e.g. "~/writing". */
    writing: string;
  };
  /** Placeholder shown in the writing section when there are no posts yet. */
  writingEmpty: string;
}

/** A social share image (Open Graph / Twitter Card). */
export interface SeoImage {
  /** Site-root-relative path, e.g. "/og.png". */
  path: string;
  /** Alt text describing the card. */
  alt: string;
  width: number;
  height: number;
  /** MIME type, e.g. "image/png". */
  type: string;
}

/** The person the site represents — surfaced as JSON-LD `Person`. */
export interface SeoPerson {
  name: string;
  jobTitle: string;
}

/** Page metadata injected into the HTML shell at build time (see build-site.mjs). */
export interface SeoMeta {
  /** Document `<title>` and social title. */
  title: string;
  /** Site name for `og:site_name`, JSON-LD `WebSite.name` and the web manifest. */
  siteName: string;
  /** `<meta name="description">`, also used for social cards and JSON-LD. */
  description: string;
  /**
   * Canonical production origin, no trailing slash, e.g.
   * "https://charliecrane.dev". Drives the canonical link, `og:url`,
   * JSON-LD and the absolute URLs in robots.txt / sitemap.xml.
   */
  siteUrl: string;
  /** Social share image used for both Open Graph and Twitter cards. */
  image: SeoImage;
  /** Open Graph locale, e.g. "en_GB". */
  locale: string;
  /** Identity behind the site, surfaced as JSON-LD `Person`. */
  person: SeoPerson;
}

/** The full, hand-authored configuration + content for the page. */
export interface SiteConfig {
  identity: Identity;
  /** SEO/social metadata baked into index.html at build (single source of truth). */
  seo: SeoMeta;
  /** Small fixed UI strings (section labels, panel titles, button labels). */
  ui: UiLabels;
  nav: NavItem[];
  socials: SocialLink[];
  hero: HeroContent;
  about: AboutContent;
  tools: ToolsContent;
  activity: ActivityContent;
  posts: Post[];
  footer: FooterContent;
}

/**
 * Everything the Tools language bar and the Activity section show, baked from
 * GitHub at build time (src/github-activity.generated.ts, via src/seed.ts).
 * Commit times are raw ISO strings: their relative age is worked out at render
 * against the visitor's clock, so an old build never claims "just now".
 */
export interface ActivityData {
  /** The curated filter repos, in display order ("All repos" is added first by the UI). */
  repos: string[];
  /** Human commits from those repos, newest first (at most 10 per repo). */
  commits: RepoCommit[];
  /** The last year's calendar, one Sunday-first column per week (empty without a build token). */
  weeks: ContributionWeek[];
  /** Contributions in the last year. */
  contributionTotal: number;
  publicRepoCount: number;
  profileUrl: string;
  /** Language-bar shares (TypeScript, Python, CSS, Other); empty when unknown. */
  languages: LanguageShare[];
  /** Start of the language bar's window, `YYYY-MM-DD`. */
  languageSince: string;
}
