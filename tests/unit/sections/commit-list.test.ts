import { describe, expect, it } from "vitest";
import { fillCommitList, renderCommitList, renderCommitRow } from "../../../src/sections/commit-list.js";
import { repoCommit } from "../helpers.js";

const NOW = new Date("2026-12-17T12:00:00Z");
const commit = repoCommit("PiLedger", "b9da8c50", "2026-12-14T12:00:00Z", "Split the bundle (#213)");

describe("renderCommitRow", () => {
  it("is one link to the commit holding the SHA, message and repo · age", () => {
    const row = renderCommitRow(commit, NOW);
    const links = row.querySelectorAll("a");
    expect(links).toHaveLength(1);
    const link = links[0]!;
    expect(link.className).toBe("commit");
    expect(link.getAttribute("href")).toBe(commit.url);
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    expect(link.querySelector(".commit__sha")?.textContent).toBe("b9da8c");
    expect(link.querySelector(".commit__msg")?.textContent).toBe("Split the bundle (#213)");
    expect(link.querySelector(".commit__meta")?.textContent).toBe("PiLedger · 3d ago");
  });

  it("is named by its visible text, spaced so it reads cleanly", () => {
    const link = renderCommitRow(commit, NOW).querySelector("a")!;
    expect(link.hasAttribute("aria-label")).toBe(false);
    expect(link.textContent).toBe("b9da8c Split the bundle (#213) PiLedger · 3d ago");
  });

  it("works out the age against the clock it's given", () => {
    const later = new Date("2027-01-20T12:00:00Z");
    expect(renderCommitRow(commit, later).querySelector(".commit__meta")?.textContent).toBe("PiLedger · 1mo ago");
  });
});

describe("renderCommitList", () => {
  it("renders a list item per commit and can be refilled", () => {
    const list = renderCommitList([commit, { ...commit, sha: "x", shortSha: "aaaaaa" }], NOW);
    expect(list.tagName).toBe("UL");
    expect(list.getAttribute("data-testid")).toBe("commit-list");
    expect(list.querySelectorAll("li > a.commit")).toHaveLength(2);
    fillCommitList(list, [], NOW);
    expect(list.children).toHaveLength(0);
  });
});
