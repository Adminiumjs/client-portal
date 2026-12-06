/**
 * The built-in looks' values the owner's accent is held to (`looks.ts`) are the sheet's own (`styles/looks.css`), every
 * pair a look draws reads at AA in both themes, and an owner's accent is held over the look worn.
 */
import { aaFailures, type ResolvedTokens } from "@adminiumjs/skin-kit";
import { describe, expect, it } from "vitest";

import { flatten, ratio, resolve, rgbaHex as hexOf, tokensFor, type Rgba } from "../styles/sheet.ts";
import { brandCss, heldAccent } from "./brand.ts";
import { isLook, LOOK_IDS, LOOKS } from "./looks.ts";

const WHITE: Rgba = { r: 255, g: 255, b: 255, a: 1 };
const GROUNDS = ["--bg", "--surface", "--surface-2", "--surface-3"];
const TEXTS = ["--fg", "--fg-muted", "--fg-subtle", "--accent", "--pos", "--warn", "--danger", "--info"];

describe("the clients' pages' built-in looks", () => {
  for (const id of LOOK_IDS) {
    it(`holds ${id}'s grounds, words and accent as its sheet draws them, in both themes`, () => {
      for (const theme of ["light", "dark"] as const) {
        const sheet = tokensFor(theme, id);
        for (const [name, value] of Object.entries(LOOKS[id].tokens[theme])) expect(sheet.get(name), `${id} ${theme} ${name}`).toBe(value);
        expect(sheet.get("--accent"), `${id} ${theme} accent`).toBe(LOOKS[id].accent[theme]);
      }
    });

    for (const theme of ["light", "dark"] as const) {
      it(`reads every pair of ${id} at AA, ${theme}`, () => {
        const tokens = tokensFor(theme, id);
        const color = (name: string) => resolve(`var(${name})`, tokens);
        const page = flatten(color("--bg"), WHITE);
        const ground = (name: string) => flatten(color(name), page);
        const on = (fg: string, g: Rgba) => ratio(flatten(color(fg), g), g);
        const low: string[] = [];
        for (const g of GROUNDS) {
          for (const t of TEXTS) if (on(t, ground(g)) < 4.5) low.push(`${t} on ${g}`);
          for (const t of ["--border-control", "--focus-ring"]) if (on(t, ground(g)) < 3) low.push(`${t} on ${g}`);
          if (on("--accent", flatten(color("--accent-soft"), ground(g))) < 4.5) low.push(`--accent on its tint over ${g}`);
        }
        for (const [fg, bg] of [["--accent-fg", "--accent"], ["--accent-2-fg", "--accent-2"], ["--on-tone", "--pos"], ["--on-tone", "--warn"], ["--app-contract-fg", "--app-contract-bg"]]) if (on(fg!, ground(bg!)) < 4.5) low.push(`${fg} on ${bg}`);
        expect(low).toEqual([]);
        const kit: Record<string, string> = {};
        for (const name of [...GROUNDS, ...TEXTS, "--border-control", "--accent-fg", "--accent-2", "--accent-2-fg"]) kit[name] = hexOf(flatten(color(name), page));
        kit["--scrim-photo"] = tokens.get("--scrim-photo")!;
        const both: ResolvedTokens = { light: kit, dark: kit };
        expect(aaFailures(both).filter((p) => !/-soft$/.test(p.on)).map((p) => `${p.fg} on ${p.on} ${p.ratio.toFixed(2)}`)).toEqual([]);
      });
    }
  }

  it("knows only its own looks, the studio's own among none of them", () => {
    expect([isLook("editorial"), isLook("atelier"), isLook("outline"), isLook(null), isLook("poster")]).toEqual([true, true, false, false, false]);
  });

  it("holds an owner's accent over the look worn, and writes it above the look's own dark block", () => {
    const owner = { accent: "#ffee00", accent_dark: null };
    for (const look of [null, ...LOOK_IDS]) expect(heldAccent(owner, look)?.light.accent, String(look)).not.toBe("#ffee00");
    const css = brandCss({ accent: "#0b5d3b", accent_dark: "#7fd6a8" }, "atelier")!;
    expect(css).toContain(':root:root:root:root[data-theme="dark"]');
  });
});
