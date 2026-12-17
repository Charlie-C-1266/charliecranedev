import { describe, expect, it } from "vitest";
import { copyrightLine, renderFooter } from "../../../src/sections/footer.js";
import { siteConfig } from "../../../src/config.js";

describe("renderFooter", () => {
  it("is the #contact footer with a mailto email and socials", () => {
    const footer = renderFooter(siteConfig);
    expect(footer.tagName).toBe("FOOTER");
    expect(footer.getAttribute("id")).toBe("contact");

    const email = footer.querySelector(".site-footer__email");
    expect(email?.getAttribute("href")).toBe("mailto:hello@charliecrane.dev");
    expect(email?.textContent).toBe("hello@charliecrane.dev");

    const links = [...footer.querySelectorAll(".site-footer__link")];
    expect(links.map((link) => link.textContent)).toEqual(["GitHub", "LinkedIn", "Portfolio"]);
    expect(links.map((link) => link.getAttribute("target"))).toEqual(["_blank", "_blank", "_blank"]);
  });

  it("credits the current year in the bottom row", () => {
    const footer = renderFooter(siteConfig, new Date("2031-03-01T12:00:00Z"));
    expect(footer.querySelector(".site-footer__credit")?.textContent).toBe("© 2031 Charlie Crane · Bristol");
    expect(copyrightLine("X", new Date("2026-06-01T12:00:00Z"))).toBe("© 2026 X");
    expect(renderFooter(siteConfig).querySelector(".site-footer__credit")?.textContent).toContain(
      String(new Date().getFullYear()),
    );
  });

  it("renders the headline with no terminal prompt", () => {
    const footer = renderFooter(siteConfig);
    expect(footer.querySelector(".site-footer__title")?.textContent).toBe("Let's automate the boring bits.");
    expect(footer.textContent).not.toContain("$");
    expect(footer.textContent).not.toContain("say-hello");
  });
});
