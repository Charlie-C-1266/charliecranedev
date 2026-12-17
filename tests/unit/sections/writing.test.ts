import { describe, expect, it } from "vitest";
import {
  postMeta,
  renderComingSoon,
  renderPostList,
  renderPostRow,
  renderWriting,
} from "../../../src/sections/writing.js";
import { siteConfig } from "../../../src/config.js";
import type { Post } from "../../../src/types.js";

const post: Post = {
  title: "The flaky test lie",
  blurb: "Why just re-run it costs a day a week.",
  date: "Feb 2026",
  readingTime: "6 min",
  url: "#",
};

describe("renderPostRow", () => {
  it("is one link holding the title, description and date · read time", () => {
    const row = renderPostRow(post);
    expect(row.tagName).toBe("A");
    expect(row.querySelectorAll("a")).toHaveLength(0);
    expect(row.querySelector(".post__text .post__title")?.textContent).toBe(post.title);
    expect(row.querySelector(".post__text .post__blurb")?.textContent).toBe(post.blurb);
    expect(row.querySelector(".post__meta")?.textContent).toBe("Feb 2026 · 6 min");
    expect(row.getAttribute("href")).toBe("#");
  });

  it("formats the meta line", () => {
    expect(postMeta(post)).toBe("Feb 2026 · 6 min");
  });

  it("is named by its content, so the blurb reaches screen readers", () => {
    const row = renderPostRow(post);
    expect(row.hasAttribute("aria-label")).toBe(false);
    expect(row.textContent).toBe(`${post.title} ${post.blurb} Feb 2026 · 6 min`);
  });
});

describe("renderPostList", () => {
  it("is a list with a row per post", () => {
    const list = renderPostList([post, post]);
    expect(list.tagName).toBe("UL");
    expect(list.getAttribute("data-testid")).toBe("post-list");
    expect(list.querySelectorAll("li > a.post")).toHaveLength(2);
  });
});

describe("renderComingSoon", () => {
  it("renders the given empty-state label with a cursor", () => {
    const soon = renderComingSoon(siteConfig.ui.writingEmpty);
    expect(soon.className).toBe("writing__soon");
    expect(soon.textContent).toBe(`${siteConfig.ui.writingEmpty}_`);
    expect(soon.querySelector(".writing__cursor")?.getAttribute("aria-hidden")).toBe("true");
  });
});

describe("renderWriting", () => {
  it("renders a row per post when posts exist", () => {
    const writing = renderWriting([post, { ...post, title: "Second" }], siteConfig.ui);
    expect(writing.getAttribute("id")).toBe("writing");
    expect(writing.querySelector("h2.section__label")?.textContent).toBe(siteConfig.ui.sectionLabels.writing);
    expect(writing.querySelectorAll(".post")).toHaveLength(2);
    expect(writing.querySelector(".writing__soon")).toBeNull();
  });

  it("shows the empty-state placeholder when there are no posts", () => {
    const writing = renderWriting([], siteConfig.ui);
    expect(writing.querySelectorAll(".post")).toHaveLength(0);
    expect(writing.querySelector(".writing__soon")?.textContent).toContain(siteConfig.ui.writingEmpty);
  });
});
