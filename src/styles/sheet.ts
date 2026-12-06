/**
 * `tokens.css` read as text, for the tests that measure it (`tokens.test.ts`, `app/brand.test.ts`): each colour
 * resolved through its `var()`s and `color-mix()`es, flattened onto its ground, the WCAG 2 ratio taken.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { rgbToHex } from "@adminiumjs/skin-kit";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const SOURCE = read("src/styles/tokens.css");
/** The built-in looks (`looks.css`), each a block over the studio's own. */
const LOOKS_SOURCE = read("src/styles/looks.css");

function declarationsIn(block: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const m of block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) out.set(m[1]!, m[2]!.replace(/\s+/g, " ").trim());
  return out;
}

const blocks = (selector: RegExp, source = SOURCE) => [...source.matchAll(new RegExp(`(^|\\n)${selector.source}\\s*\\{([^}]*)\\}`, "g"))].map((m) => declarationsIn(m[2]!));

/**
 * Light: the `:root` block. Dark: that, then the `:root[data-theme="dark"]` block, as the cascade resolves them. With a
 * look (`looks.css`): its light block over those, and in dark its `[data-theme="dark"]` block over that.
 */
export function tokensFor(theme: "light" | "dark", look: string | null = null): Map<string, string> {
  const table = new Map<string, string>();
  for (const b of blocks(/:root/)) for (const [k, v] of b) table.set(k, v);
  if (theme === "dark") for (const b of blocks(/:root\[data-theme="dark"\]/)) for (const [k, v] of b) table.set(k, v);
  if (look !== null) {
    for (const b of blocks(new RegExp(`:root\\[data-look="${look}"\\]`), LOOKS_SOURCE)) for (const [k, v] of b) table.set(k, v);
    if (theme === "dark") for (const b of blocks(new RegExp(`:root\\[data-look="${look}"\\]\\[data-theme="dark"\\]`), LOOKS_SOURCE)) for (const [k, v] of b) table.set(k, v);
  }
  return table;
}

export type Rgba = { r: number; g: number; b: number; a: number };

function hsl(h: number, s: number, l: number): [number, number, number] {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

export function resolve(expr: string, tokens: Map<string, string>, seen = new Set<string>()): Rgba {
  const value = expr.trim();
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value);
  if (hex !== null) {
    const h = hex[1]!.length === 3 ? [...hex[1]!].map((c) => c + c).join("") : hex[1]!;
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: 1 };
  }
  if (value === "transparent") return { r: 0, g: 0, b: 0, a: 0 };
  const rgba = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/.exec(value);
  if (rgba !== null) return { r: Number(rgba[1]), g: Number(rgba[2]), b: Number(rgba[3]), a: rgba[4] === undefined ? 1 : Number(rgba[4]) };
  const hs = /^hsl\(\s*([\d.]+)\s+([\d.]+)%\s+([\d.]+)%\s*(?:\/\s*([\d.]+)\s*)?\)$/.exec(value);
  if (hs !== null) {
    const [r, g, b] = hsl(Number(hs[1]), Number(hs[2]) / 100, Number(hs[3]) / 100);
    return { r, g, b, a: hs[4] === undefined ? 1 : Number(hs[4]) };
  }
  const mix = /^color-mix\(\s*in\s+srgb\s*,\s*(.+?)\s+([\d.]+)%\s*,\s*(.+?)\s*\)$/i.exec(value);
  if (mix !== null) {
    // Premultiplied, as CSS mixes: the hue of a colour mixed toward transparent stays.
    const a = resolve(mix[1]!, tokens, seen);
    const p = Number(mix[2]) / 100;
    const b = resolve(mix[3]!, tokens, seen);
    const alpha = a.a * p + b.a * (1 - p);
    if (alpha === 0) return { r: 0, g: 0, b: 0, a: 0 };
    const ch = (x: number, y: number) => (x * a.a * p + y * b.a * (1 - p)) / alpha;
    return { r: ch(a.r, b.r), g: ch(a.g, b.g), b: ch(a.b, b.b), a: alpha };
  }
  const ref = /^var\(\s*(--[\w-]+)\s*(?:,\s*(.+))?\)$/.exec(value);
  if (ref !== null) {
    const name = ref[1]!;
    if (seen.has(name)) throw new Error(`${name} refers to itself`);
    const next = tokens.get(name);
    if (next !== undefined) return resolve(next, tokens, new Set([...seen, name]));
    if (ref[2] !== undefined) return resolve(ref[2], tokens, seen);
    throw new Error(`no value for ${name}`);
  }
  throw new Error(`this test cannot resolve the colour “${value}”`);
}

export function flatten(over: Rgba, under: Rgba): Rgba {
  return { r: over.r * over.a + under.r * (1 - over.a), g: over.g * over.a + under.g * (1 - over.a), b: over.b * over.a + under.b * (1 - over.a), a: 1 };
}

function luminance({ r, g, b }: Rgba): number {
  const c = (v: number) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b);
}

export function ratio(a: Rgba, b: Rgba): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

export const rgbaHex = ({ r, g, b }: Rgba) => rgbToHex([Math.round(r), Math.round(g), Math.round(b)]);

