// Domain model for the site. These are compile-time-only shapes: `tsc` erases
// the file when emitting JavaScript. Everything the UI renders is described
// here, so a typo in the data or a render function is caught before it ships.

import type { LanguageShare } from "./github/activity-types.js";

/** The only piece of persistent UI state. */
export type Theme = "light" | "dark";

/** GitHub contribution-cell intensity, 0 (empty) … 4 (hottest). */
export type HeatLevel = 0 | 1 | 2 | 3 | 4;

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
  /** Real GitHub account used for the live API (e.g. "Charlie-C-1266"). */
  githubUsername: string;
  /** Display handle shown in the GitHub panel (e.g. "@Charlie-C-1266"). */
  githubHandle: string;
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
  /** GitHub panel (activity section). */
  github: {
    /** Panel heading, e.g. "github". */
    title: string;
    /** Profile link label, e.g. "view profile →". */
    profileLink: string;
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
  posts: Post[];
  footer: FooterContent;
}

/**
 * A commit row in the activity commit list. The timestamp is carried as a raw ISO
 * string, NOT a pre-formatted "2h ago": the age is computed at render time so a
 * statically built page never claims a two-week-old commit was "just now".
 */
export interface Commit {
  hash: string;
  message: string;
  /** Commit authorship time, ISO 8601. Formatted for display by the renderer. */
  dateIso: string;
  url?: string;
}

/** One cell of the GitHub contribution heat grid. */
export interface ContributionCell {
  level: HeatLevel;
  /** Contribution count for the day (used for the hover title / a11y). */
  count: number;
  /** ISO date of the cell, when known. */
  date?: string;
}

/** Everything shown in the GitHub panel (section 5, right). */
export interface GitHubSummary {
  handle: string;
  profileUrl: string;
  contributions: ContributionCell[];
  contributionCount: number;
  repoCount: number;
}

/** The live-capable data shown in the recent-activity section. */
export interface ActivityData {
  commits: Commit[];
  github: GitHubSummary;
  /** Language-bar shares (TypeScript, Python, CSS, Other); empty when unknown. */
  languages: LanguageShare[];
  /** Start of the language bar's window, `YYYY-MM-DD`. */
  languageSince: string;
}
