import { describe, expect, it } from "vitest";
import { renderFooter } from "../../../src/sections/footer.js";
import { siteConfig } from "../../../src/config.js";

describe("renderFooter", () => {
  it("is the #contact footer with a mailto email and socials", () => {
    const footer = renderFooter(siteConfig);
    expect(footer.tagName).toBe("FOOTER");
    expect(footer.getAttribute("id")).toBe("contact");

    const email = footer.querySelector(".site-footer__email");
    expect(email?.getAttribute("href")).toBe("mailto:hello@charliecrane.dev");
    expect(email?.textContent).toBe("hello@charliecrane.dev");

    const socials = [...footer.querySelectorAll(".social")].map((link) => link.textContent);
    expect(socials).toEqual(["GitHub", "LinkedIn", "Portfolio & CV"]);
  });

  it("renders the headline with no terminal prompt", () => {
    const footer = renderFooter(siteConfig);
    expect(footer.querySelector(".site-footer__title")?.textContent).toBe("Let's automate the boring bits.");
    expect(footer.textContent).not.toContain("$");
    expect(footer.textContent).not.toContain("say-hello");
  });
});
