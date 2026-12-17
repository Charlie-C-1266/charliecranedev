import { type ElChild, el } from "../dom.js";

/** What a homepage section puts in the shared shell. */
export interface SectionShell {
  /** Section id, the nav anchor (e.g. "tools"). */
  id: string;
  /** The quiet mono label, e.g. "~/tools". It is the section's heading. */
  label: string;
  /** Extra content in the label column, under the label (e.g. an intro line). */
  aside?: ElChild[];
  /** The content column. */
  content: ElChild[];
}

/** Id of the heading that names a section, e.g. "tools-label". */
export function sectionLabelId(id: string): string {
  return `${id}-label`;
}

/**
 * The shared section shell (brief §3 and §5):
 *
 *   section.section#<id>[aria-labelledby=<id>-label][data-testid=section-<id>]
 *     div.section__label-col  → h2.section__label#<id>-label, then the aside
 *     div.section__content    → the content
 *
 * The section carries the top rule, the 72px padding and the hover effect;
 * the two columns wrap into one on narrow screens.
 */
export function renderSection(shell: SectionShell): HTMLElement {
  const labelId = sectionLabelId(shell.id);
  const labelCol = el("div", {
    class: "section__label-col",
    children: [
      el("h2", { class: "section__label", text: shell.label, attrs: { id: labelId } }),
      ...(shell.aside ?? []),
    ],
  });

  return el("section", {
    class: "section",
    attrs: { id: shell.id, "aria-labelledby": labelId, "data-testid": `section-${shell.id}` },
    children: [labelCol, el("div", { class: "section__content", children: shell.content })],
  });
}
