import { el, linkTo } from "../dom.js";
import type { ElChild } from "../dom.js";
import type { Post, UiLabels } from "../types.js";
import { renderSection } from "./shell.js";

/** A post's metadata line, e.g. "17 Jul 2026 · 2 min". */
export function postMeta(post: Post): string {
  return `${post.date} · ${post.readingTime}`;
}

/**
 * A writing row: one link holding the title and description on the left and
 * "date · read time" on the right (stacked under them on mobile). Named by its
 * content rather than an aria-label, so the description reaches screen readers
 * too (WCAG 2.5.3 Label in Name); the spaces keep that name readable.
 */
export function renderPostRow(post: Post): HTMLAnchorElement {
  const text = el("span", {
    class: "post__text",
    children: [
      el("span", { class: "post__title", text: post.title }),
      " ",
      el("span", { class: "post__blurb", text: post.blurb }),
    ],
  });

  return linkTo(post.url, "post", [text, " ", el("span", { class: "post__meta", text: postMeta(post) })]);
}

/** Placeholder shown when there are no posts yet. */
export function renderComingSoon(label: string): HTMLElement {
  return el("div", {
    class: "writing__soon",
    children: [label, el("span", { class: "writing__cursor", text: "_", attrs: { "aria-hidden": "true" } })],
  });
}

/** The post rows, as a list with no dividers. */
export function renderPostList(posts: Post[]): HTMLUListElement {
  return el("ul", {
    class: "posts",
    attrs: { "data-testid": "post-list" },
    children: posts.map((post) => el("li", { children: [renderPostRow(post)] })),
  });
}

/** Writing (`~/writing`): the post rows, or the empty placeholder when there are none. */
export function renderWriting(posts: Post[], ui: UiLabels): HTMLElement {
  const body: ElChild[] = posts.length > 0 ? [renderPostList(posts)] : [renderComingSoon(ui.writingEmpty)];
  return renderSection({ id: "writing", label: ui.sectionLabels.writing, content: body });
}
