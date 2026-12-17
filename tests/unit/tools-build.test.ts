import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
// Build-time helpers for content/tools.json (plain ESM, never shipped).
import { renderToolsManifest, validateTools } from "../../scripts/tools.mjs";

const ok = { name: "Vitest", url: "https://vitest.dev" };

describe("validateTools", () => {
  it("accepts the committed content/tools.json", () => {
    const raw = JSON.parse(readFileSync(join(process.cwd(), "content", "tools.json"), "utf8"));
    expect(validateTools(raw)).toHaveLength(12);
  });

  it("returns the tools, trimming names", () => {
    expect(validateTools([{ name: " Vitest ", url: ok.url }])).toEqual([ok]);
  });

  it.each([
    ["not an array", { tools: [] }, /non-empty array/],
    ["an empty array", [], /non-empty array/],
    ["a non-object entry", ["Vitest"], /\[0\] must be an object/],
    ["a null entry", [null], /\[0\] must be an object/],
    ["an array entry", [[]], /\[0\] must be an object/],
    ["a blank name", [{ name: " ", url: ok.url }], /\[0\]\.name/],
    ["a missing name", [{ url: ok.url }], /\[0\]\.name/],
    ["a non-https URL", [{ name: "x", url: "http://x.dev" }], /\[0\]\.url/],
    ["a missing URL", [{ name: "x" }], /\[0\]\.url/],
    ["an unknown key", [{ ...ok, icon: "v" }], /unknown keys: icon/],
    ["a duplicate", [ok, ok], /\[1\]\.name "Vitest" is listed twice/],
  ])("rejects %s", (_label, raw, message) => {
    expect(() => validateTools(raw)).toThrow(message);
  });
});

describe("renderToolsManifest", () => {
  it("emits a typed module with one row per tool", () => {
    const source = renderToolsManifest([ok]);
    expect(source).toContain("@generated");
    expect(source).toContain('import type { Tool } from "./types.js";');
    expect(source).toContain(
      'export const generatedTools: Tool[] = [\n  {"name":"Vitest","url":"https://vitest.dev"},\n];',
    );
  });
});
