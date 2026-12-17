import { el } from "../dom.js";
import type { ToolsContent } from "../types.js";

/** Tools band: the section label and its intro line. */
export function renderTools(tools: ToolsContent, label: string): HTMLElement {
  return el("section", {
    class: "tools",
    attrs: { id: "tools", "aria-label": "Tools" },
    children: [el("div", { class: "prompt", text: label }), el("p", { class: "tools__intro", text: tools.intro })],
  });
}
