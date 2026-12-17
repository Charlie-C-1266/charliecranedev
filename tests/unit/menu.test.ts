import { describe, expect, it } from "vitest";
import { bindMenu, MENU_OPEN_CLASS } from "../../src/menu.js";

function setup() {
  const header = document.createElement("header");
  const button = document.createElement("button");
  const panel = document.createElement("nav");
  const link = document.createElement("a");
  link.href = "#tools";
  const text = document.createElement("span");
  panel.append(link, text);
  header.append(button, panel);
  document.body.append(header);
  const menu = bindMenu(header, button, panel);
  return { header, button, panel, link, text, menu };
}

describe("bindMenu", () => {
  it("opens and closes from the button, keeping aria-expanded and the icon in step", () => {
    const { header, button, menu } = setup();
    expect(menu.isOpen).toBe(false);

    button.click();
    expect(menu.isOpen).toBe(true);
    expect(header.classList.contains(MENU_OPEN_CLASS)).toBe(true);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(button.querySelector(".icon--close")).not.toBeNull();

    button.click();
    expect(menu.isOpen).toBe(false);
    expect(header.classList.contains(MENU_OPEN_CLASS)).toBe(false);
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(button.querySelector(".icon--menu")).not.toBeNull();
  });

  it("closes on Escape and returns focus to the button", () => {
    const { header, button, menu } = setup();
    menu.open();
    header.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(menu.isOpen).toBe(false);
    expect(document.activeElement).toBe(button);
  });

  it("ignores other keys and Escape while closed", () => {
    const { header, menu } = setup();
    header.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(menu.isOpen).toBe(false);
    menu.open();
    header.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(menu.isOpen).toBe(true);
  });

  it("closes when a nav link is followed, but not on other clicks in the panel", () => {
    const { link, text, menu } = setup();
    menu.open();
    text.click();
    expect(menu.isOpen).toBe(true);
    link.click();
    expect(menu.isOpen).toBe(false);
  });
});
