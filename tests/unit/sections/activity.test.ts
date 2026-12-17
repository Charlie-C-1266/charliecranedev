import { describe, expect, it } from "vitest";
import { renderActivity } from "../../../src/sections/activity.js";
import { siteConfig } from "../../../src/config.js";
import { seedActivity } from "../../../src/seed.js";

describe("renderActivity", () => {
  it("is the #activity section shell with the commit list and github panel, and no terminal frame", () => {
    const activity = renderActivity(siteConfig, seedActivity);
    expect(activity.getAttribute("id")).toBe("activity");
    expect(activity.classList.contains("section")).toBe(true);
    expect(activity.querySelector(".section__label")?.textContent).toBe(siteConfig.ui.sectionLabels.activity);
    expect(activity.querySelector(".terminal")).toBeNull();
    expect(activity.textContent).not.toContain("charlie@testing");
    expect(activity.querySelector('[data-testid="commit-list"]')).not.toBeNull();
    expect(activity.querySelector('[data-testid="github-panel"]')).not.toBeNull();
    expect(activity.querySelectorAll(".commit")).toHaveLength(seedActivity.commits.length);
  });
});
