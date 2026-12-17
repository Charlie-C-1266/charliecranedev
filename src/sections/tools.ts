import { el } from "../dom.js";
import type { ToolsContent } from "../types.js";
import { renderSection } from "./shell.js";

/** Tools (`~/tools`): the label and intro line. The tools list and language bar come later. */
export function renderTools(tools: ToolsContent, label: string): HTMLElement {
  return renderSection({
    id: "tools",
    label,
    aside: [el("p", { class: "section__intro", text: tools.intro })],
    content: [],
  });
}
