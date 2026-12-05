import { describe, expect, it } from "vitest";

import { tokensFor } from "../styles/sheet.ts";
import { brandCss, heldAccent, STUDIO_LOOK } from "./brand.ts";

describe("the studio's brand on the clients' pages", () => {
  it("writes nothing when the owner typed no accent", () => {
    expect(brandCss(null)).toBeNull();
    expect(brandCss({ accent: null, accent_dark: null })).toBeNull();
  });
  it("holds a typed accent, with words that read on it and its own tint, in both themes", () => {
    const pair = heldAccent({ accent: "#0f766e", accent_dark: null });
    expect(pair).not.toBeNull();
    expect(pair!.light.accent).toMatch(/^#[0-9a-f]{6}$/);
    const css = brandCss({ accent: "#0f766e", accent_dark: null })!;
    expect(css).toContain(":root:root:root:root {");
    expect(css).toContain(':root:root:root:root[data-theme="dark"] {');
    expect(css).toMatch(/--accent: #[0-9a-f]{6}; --accent-fg: #[0-9a-f]{6}; --accent-soft: rgba\(\d+, \d+, \d+, 0\.08\);/);
  });
  it("moves a pale accent until it reads", () => {
    const pair = heldAccent({ accent: "#ffff00", accent_dark: "#ffff00" })!;
    expect(pair.light.accent).not.toBe("#ffff00");
  });
  it("leaves out what is not a colour", () => {
    expect(brandCss({ accent: "red; } body { display: none", accent_dark: null })).toBeNull();
  });
  it("holds over the same colours tokens.css sets", () => {
    for (const theme of ["light", "dark"] as const) {
      const tokens = tokensFor(theme);
      for (const [name, value] of Object.entries(STUDIO_LOOK.tokens[theme])) expect(tokens.get(name), `${theme} ${name}`).toBe(value);
      expect(tokens.get("--accent"), `${theme} accent`).toBe(STUDIO_LOOK.accent[theme]);
    }
  });
});
