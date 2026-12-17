import { describe, expect, it, vi } from "vitest";
import { renderChip, renderRepoFilter } from "../../../src/sections/repo-filter.js";

const labels = { allRepos: "All repos", groupLabel: "Filter commits by repo" };

describe("renderChip", () => {
  it("is a toggle button carrying its repo", () => {
    const chip = renderChip("PiLedger", "PiLedger", false);
    expect(chip.getAttribute("type")).toBe("button");
    expect(chip.getAttribute("aria-pressed")).toBe("false");
    expect(chip.dataset.repo).toBe("PiLedger");
    expect(renderChip("All repos", null, true).dataset.repo).toBe("");
  });
});

describe("renderRepoFilter", () => {
  it("lists All repos first, pressed, then the repos in order", () => {
    const filter = renderRepoFilter(["PiLedger", "site"], labels, () => {});
    expect(filter.getAttribute("role")).toBe("group");
    expect(filter.getAttribute("aria-label")).toBe("Filter commits by repo");
    expect(filter.getAttribute("data-testid")).toBe("repo-filter");
    const chips = [...filter.querySelectorAll("button")];
    expect(chips.map((c) => c.textContent)).toEqual(["All repos", "PiLedger", "site"]);
    expect(chips.map((c) => c.getAttribute("aria-pressed"))).toEqual(["true", "false", "false"]);
  });

  it("presses the clicked chip alone and reports its repo", () => {
    const onSelect = vi.fn();
    const filter = renderRepoFilter(["PiLedger", "site"], labels, onSelect);
    const chips = [...filter.querySelectorAll("button")];
    chips[2]?.click();
    expect(onSelect).toHaveBeenLastCalledWith("site");
    expect(chips.map((c) => c.getAttribute("aria-pressed"))).toEqual(["false", "false", "true"]);
    chips[0]?.click();
    expect(onSelect).toHaveBeenLastCalledWith(null);
    expect(chips.map((c) => c.getAttribute("aria-pressed"))).toEqual(["true", "false", "false"]);
  });
});
