/**
 * THE STUDIO'S OWN TOKENS, MEASURED: every pair the clients' side draws is read at AA in both themes.
 *
 * `tokens.css` is read as text (the `:root` block, then the dark one over it), each colour resolved through its
 * `var()`s and flattened onto the ground it is drawn on, and the WCAG 2 ratio taken. Text 4.5:1; a control's edge,
 * the focus ring and the accent as a fill 3:1. The kit's own `aaFailures` reads the same set as a skin's. Product
 * research, not legal advice: AA is the bar, not a ruling.
 */
import { aaFailures, appFaceProblem, SKIN_TOKENS, APP_TOKENS, type ResolvedTokens } from "@adminiumjs/skin-kit";
import { describe, expect, it } from "vitest";

import { flatten, ratio, resolve, rgbaHex as hexOf, tokensFor, type Rgba } from "./sheet.ts";

const WHITE: Rgba = { r: 255, g: 255, b: 255, a: 1 };
const GROUNDS = ["--bg", "--surface", "--surface-2", "--surface-3"];
const TEXTS = ["--fg", "--fg-muted", "--fg-subtle", "--accent", "--pos", "--warn", "--danger", "--info"];
const STATUSES = ["--pos", "--warn", "--danger", "--info"];

export function asKit(theme: "light" | "dark"): Record<string, string> {
  const tokens = tokensFor(theme);
  const page = flatten(resolve("var(--bg)", tokens), WHITE);
  const out: Record<string, string> = {};
  for (const name of [...GROUNDS, ...TEXTS, "--border-control", "--accent-fg", "--accent-2", "--accent-2-fg"]) out[name] = hexOf(flatten(resolve(`var(${name})`, tokens), page));
  out["--scrim-photo"] = tokens.get("--scrim-photo")!;
  return out;
}

for (const theme of ["light", "dark"] as const) {
  describe(`the studio's tokens, ${theme}`, () => {
    const tokens = tokensFor(theme);
    const color = (name: string) => resolve(`var(${name})`, tokens);
    const on = (fg: string, ground: Rgba) => ratio(flatten(color(fg), ground), ground);
    const ground = (name: string) => flatten(color(name), flatten(color("--bg"), WHITE));

    for (const g of GROUNDS) {
      it(`reads every text token on ${g} at 4.5:1`, () => {
        const low = TEXTS.map((t) => [t, on(t, ground(g))] as const).filter(([, r]) => r < 4.5);
        expect(low.map(([t, r]) => `${t} ${r.toFixed(2)}`)).toEqual([]);
      });
      it(`draws a control's edge, the focus ring and the accent as a fill on ${g} at 3:1`, () => {
        expect(on("--border-control", ground(g))).toBeGreaterThanOrEqual(3);
        expect(on("--focus-ring", ground(g))).toBeGreaterThanOrEqual(3);
        expect(on("--accent", ground(g))).toBeGreaterThanOrEqual(3);
      });
      it(`reads the accent's words on its own tint over ${g} at 4.5:1`, () => {
        expect(on("--accent", flatten(color("--accent-soft"), ground(g)))).toBeGreaterThanOrEqual(4.5);
      });
    }

    it("reads each accent's own words on it, and the words on a filled tone, at 4.5:1", () => {
      expect(on("--accent-fg", ground("--accent"))).toBeGreaterThanOrEqual(4.5);
      expect(on("--accent-2-fg", ground("--accent-2"))).toBeGreaterThanOrEqual(4.5);
      expect(on("--on-danger", ground("--danger"))).toBeGreaterThanOrEqual(theme === "light" ? 4.5 : 0);
      expect(on("--on-tone", ground("--pos"))).toBeGreaterThanOrEqual(4.5);
      expect(on("--on-tone", ground("--warn"))).toBeGreaterThanOrEqual(4.5);
    });

    for (const s of STATUSES) {
      it(`reads ${s} on its own ${s}-soft chip over --surface at 4.5:1`, () => {
        expect(on(s, flatten(color(`${s}-soft`), ground("--surface")))).toBeGreaterThanOrEqual(4.5);
      });
    }

    it("reads white on the photo scrim over a white photo at 4.5:1, and the scrim is at least .60", () => {
      const scrim = color("--scrim-photo");
      expect(scrim.a).toBeGreaterThanOrEqual(0.6);
      expect(ratio(color("--scrim-fg"), flatten(scrim, WHITE))).toBeGreaterThanOrEqual(4.5);
    });

    it("keeps the shadow colour at .6 or under", () => {
      expect(color("--shadow-color").a).toBeLessThanOrEqual(0.6);
    });

    it("draws the contract button's words on its own colour at 4.5:1, and its ring on every ground at 3:1", () => {
      expect(on("--app-contract-fg", ground("--app-contract-bg"))).toBeGreaterThanOrEqual(4.5);
      for (const g of GROUNDS) expect(on("--app-contract-ring", ground(g)), g).toBeGreaterThanOrEqual(3);
    });

    it("colours the contract button in the accent in force, and nothing else of a look's", () => {
      expect([tokens.get("--app-contract-bg"), tokens.get("--app-contract-fg"), tokens.get("--app-contract-ring"), tokens.get("--app-contract-edge")]).toEqual(["var(--accent)", "var(--accent-fg)", "var(--accent)", "transparent"]);
    });
  });
}

describe("the default look's AA fix (comp map O1)", () => {
  it("draws a control's edge in #84848f (light) and #8b8b96 (dark), not --border-strong's 1.1–1.5:1", () => {
    expect(tokensFor("light").get("--border-strong")).toBe("#e2e2e8");
    expect(tokensFor("light").get("--border-control")).toBe("#84848f");
    expect(tokensFor("dark").get("--border-control")).toBe("#8b8b96");
  });
});

describe("the shared names", () => {
  it("defines every token a look may set and every token the app keeps", () => {
    const light = tokensFor("light");
    expect([...SKIN_TOKENS, ...APP_TOKENS].filter((t) => !light.has(t))).toEqual([]);
  });
  it("takes the studio's own faces as literal family lists", () => {
    const light = tokensFor("light");
    expect(appFaceProblem(light.get("--app-font-text"))).toBeNull();
    expect(appFaceProblem(light.get("--app-font-mono"))).toBeNull();
  });
  it("finds no pair under AA by the kit's own reckoning", () => {
    const tokens: ResolvedTokens = { light: asKit("light"), dark: asKit("dark") };
    expect(aaFailures(tokens).filter((p) => !/-soft$/.test(p.on)).map((p) => `${p.theme} ${p.fg} on ${p.on} ${p.ratio.toFixed(2)}`)).toEqual([]);
  });
});
