import { describe, expect, it } from "vitest";
import { siteConfig } from "../../src/config.js";

describe("siteConfig", () => {
  it("provides the core identity fields", () => {
    const { identity } = siteConfig;
    expect(identity.brand).toBe("charliecrane");
    expect(identity.brandTld).toBe(".dev");
    expect(identity.email).toBe("hello@charliecrane.dev");
    expect(identity.githubUsername).toBeTruthy();
    expect(identity.githubUrl).toMatch(/^https:\/\/github\.com\//);
  });

  it("carries the charliecrane.dev SEO identity", () => {
    // The build injects these into index.html — keep them the single source.
    expect(siteConfig.seo.title).toBe("Charlie Crane");
    expect(siteConfig.seo.siteName).toBe("Charlie Crane");
    expect(siteConfig.seo.siteUrl).toBe("https://charliecrane.dev");
    expect(siteConfig.seo.person.name).toBe("Charlie Crane");
    expect(siteConfig.seo.description).toContain("Bristol");
  });

  it("has the section content wired up", () => {
    expect(siteConfig.nav.length).toBeGreaterThan(0);
    expect(siteConfig.about.lead.length).toBeGreaterThan(0);
    expect(siteConfig.about.highlights.length).toBeGreaterThan(0);
    expect(siteConfig.tools.intro).toBeTruthy();
    expect(siteConfig.socials.length).toBeGreaterThan(0);
  });

  it("keeps the unpublished caniaffordthat post out of the listing", () => {
    expect(siteConfig.posts.map((post) => post.url)).not.toContain("/blog/why-i-built-caniaffordthat");
  });

  it("wires up blog posts from the generated manifest, each well-formed", () => {
    // Posts come from content/blog/*.md via scripts/build-blog-manifest.mjs.
    // With no posts the array is empty and the writing section shows
    // "coming soon"; here we assert whatever is present is shaped correctly.
    for (const post of siteConfig.posts) {
      expect(post.title).toBeTruthy();
      expect(post.url).toMatch(/^\/blog\//);
      expect(post.readingTime).toMatch(/\d+ min/);
    }
  });

  it("lists GitHub, LinkedIn and the portfolio as socials", () => {
    expect(siteConfig.socials).toEqual([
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
    ]);
  });

  it("holds the hero copy without a lead paragraph or chips", () => {
    expect(siteConfig.hero).toEqual({
      eyebrow: "Senior Test Engineer · Test Automation & DevOps · Bristol, UK",
      eyebrowShort: "Senior Test Engineer · Bristol, UK",
      title: "I write tests that run themselves",
      titleStop: ".",
    });
  });

  it("centralises the fixed UI strings (section labels, panel titles, labels)", () => {
    const { ui } = siteConfig;
    expect(ui.contactCta).toBeTruthy();
    expect(ui.themeToggle).toEqual({ toDark: "Switch to dark mode", toLight: "Switch to light mode" });
    expect(ui.menu).toBe("Menu");
    // Section labels are quiet `~/section` paths, never `$ ~/…` shell prompts.
    expect(ui.sectionLabels).toEqual({
      about: "~/about",
      tools: "~/tools",
      activity: "~/activity",
      writing: "~/writing",
    });
    expect(ui.github.title).toBeTruthy();
    expect(ui.writingEmpty).toBeTruthy();
  });

  it("holds the footer copy", () => {
    expect(siteConfig.footer).toEqual({
      title: "Let's automate the boring bits.",
      email: "hello@charliecrane.dev",
      credit: "Charlie Crane · Bristol",
    });
  });

  it("mentions none of the retired projects in hand-authored config", () => {
    // Posts are generated from content/blog (drafts are filtered there).
    const text = JSON.stringify({ ...siteConfig, posts: [] }).toLowerCase();
    expect(text).not.toContain("caniaffordthat");
    expect(text).not.toContain("primaite");
    expect(text).not.toContain("testingcharlie.co.uk");
  });
});
