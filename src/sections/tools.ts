import { el, externalLink } from "../dom.js";
import type { LanguageShare } from "../github/activity-types.js";
import type { Tool, ToolsContent } from "../types.js";
import { renderLanguageBar } from "./language-bar.js";
import { renderSection } from "./shell.js";

/**
 * One tool: a link to its official site, named by its visible text. The `↗`
 * is decorative (hidden from assistive tech); on desktop it slides in on hover
 * or focus, on mobile the tool is a pill tag with the arrow always shown.
 */
export function renderTool(tool: Tool): HTMLLIElement {
  const link = externalLink(tool.url, "tool", [
    el("span", { class: "tool__name", text: tool.name }),
    el("span", { class: "tool__arrow", text: "↗", attrs: { "aria-hidden": "true" } }),
  ]);
  return el("li", { class: "tools__item", children: [link] });
}

/** The tool grid: one link per tool, in the curated order. */
export function renderToolList(tools: Tool[]): HTMLUListElement {
  return el("ul", {
    class: "tools",
    attrs: { "data-testid": "tool-list" },
    children: tools.map(renderTool),
  });
}

/** The baked language mix shown above the tools. */
export interface LanguageMix {
  shares: LanguageShare[];
  /** Window start, `YYYY-MM-DD`. */
  since: string;
}

/** Tools (`~/tools`): the intro beside the language bar and the tool grid. */
export function renderTools(tools: ToolsContent, label: string, languages: LanguageMix): HTMLElement {
  const bar = renderLanguageBar(languages.shares, languages.since, tools.languageCaption);
  return renderSection({
    id: "tools",
    label,
    aside: [el("p", { class: "section__intro", text: tools.intro })],
    content: [...(bar ? [bar] : []), renderToolList(tools.items)],
  });
}
