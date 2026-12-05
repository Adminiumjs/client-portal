/**
 * THE CLIENTS' SHEETS READ TOKENS, NOT LITERALS.
 *
 * A look (a skin's tokens) moves the clients' side only through what the sheets read from `tokens.css`. A literal
 * size, corner, weight, face or colour in a sheet the clients' side loads would stay put under every look, so each
 * is a token here (V23: the literal's own value, one for one). What stays literal is listed below with why.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/** The sheets the clients' side draws with (the desk's share `base`, `frame`, `primitives`). */
export const CLIENT_SHEETS = ["base.css", "frame.css", "primitives.css", "client.css", "enquire.css", "sheets.css", "terms.css"];

/** What stays a literal, and why. */
const ALLOWED: Record<string, string> = {
  // the fonts' own weight ranges, in their @font-face rules
  "font-weight: 200 800": "@font-face range",
  "font-weight: 100 800": "@font-face range",
  // the fonts' own family names, in their @font-face rules
  'font-family: "Manrope"': "@font-face name",
  'font-family: "JetBrains Mono"': "@font-face name",
  "font-family: inherit": "a control takes its parent's face",
  // a circle is a circle under every look
  "border-radius: 50%": "a round marker",
  // fluid headings, each one place's own size, read with the page's width
  "font-size: clamp(24px, 4vw, 32px)": "fluid heading",
  "font-size: clamp(25px, 4vw, 33px)": "fluid heading",
  "font-size: clamp(22px, 3.4vw, 30px)": "fluid heading",
  "font-size: clamp(21px, 3.2vw, 28px)": "fluid heading",
  "font-size: clamp(20px, 3.2vw, 26px)": "fluid heading",
  "font-size: clamp(30px, 7vw, 42px)": "fluid heading",
  "font-size: clamp(21px, 3.4vw, 27px)": "fluid heading",
  "font-size: clamp(24px, 3.6vw, 36px)": "fluid heading",
  "font-size: clamp(25px, 3.2vw, 31px)": "fluid heading",
  "font-size: clamp(21px, 3vw, 28px)": "fluid heading",
  "font-size: clamp(22px, 3.6vw, 30px)": "fluid heading",
};

const read = (f: string) => readFileSync(join(process.cwd(), "src/styles", f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

describe("the clients' sheets", () => {
  for (const f of CLIENT_SHEETS) {
    it(`${f} writes no size, corner, weight or face as a literal`, () => {
      const found = [...read(f).matchAll(/(?<![-\w])(font-size|border-radius|font-weight|font-family)\s*:\s*([^;}\n]+?)\s*(?=[;}])/g)]
        .map((m) => `${m[1]}: ${m[2]}`)
        .filter((d) => !d.includes("var(") && ALLOWED[d] === undefined);
      expect(found).toEqual([]);
    });
    it(`${f} draws no colour as a hex literal`, () => {
      const found = [...read(f).matchAll(/(?<![-\w])(color|background|background-color|border(?:-[a-z-]+)?|fill|stroke)\s*:\s*[^;}]*#[0-9a-f]{3,8}\b/gi)].map((m) => m[0]);
      expect(found).toEqual([]);
    });
  }
  it("names no token the kit renamed", () => {
    const old = /var\(--(text-kicker|text-body|text-title|text-hero|radius-btn|radius-field)\)/;
    expect(CLIENT_SHEETS.filter((f) => old.test(read(f)))).toEqual([]);
  });
});
