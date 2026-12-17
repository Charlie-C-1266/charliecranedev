import { icon } from "./icons.js";

/** Class the header carries while the mobile menu is open. */
export const MENU_OPEN_CLASS = "is-menu-open";

/** Handle for a bound mobile menu. */
export interface MenuHandle {
  readonly isOpen: boolean;
  open(): void;
  close(): void;
}

/**
 * Wire the mobile menu: the button flips `aria-expanded` and the header's
 * open class (CSS shows the nav and theme toggle). Escape closes it and
 * returns focus to the button, and following a nav link closes it.
 */
export function bindMenu(header: HTMLElement, button: HTMLButtonElement, panel: HTMLElement): MenuHandle {
  let open = false;

  const set = (next: boolean): void => {
    open = next;
    header.classList.toggle(MENU_OPEN_CLASS, next);
    button.setAttribute("aria-expanded", String(next));
    button.replaceChildren(icon(next ? "close" : "menu"));
  };

  button.addEventListener("click", () => set(!open));
  header.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && open) {
      set(false);
      button.focus();
    }
  });
  panel.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a")) {
      set(false);
    }
  });

  return {
    get isOpen() {
      return open;
    },
    open: () => set(true),
    close: () => set(false),
  };
}
