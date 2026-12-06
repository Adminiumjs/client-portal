/**
 * The studio's brand on the clients' pages: its accent, held to AA.
 *
 * The owner may type an accent (and one for the dark theme) on the studio's
 * settings. The kit's `holdOwnerTheme` holds it over the studio's own colours
 * (`STUDIO_LOOK`, the same values `tokens.css` sets): a colour that would not
 * read as words on every ground, or whose own words would not read on it, is
 * moved until it does; one that is not a colour at all is left out. The held
 * accent and the words drawn on it are written on the root while
 * the clients' side is drawn (`ClientFrame`); the desk keeps the studio's own.
 * Nothing typed means nothing written, so an install with no accent looks as
 * it always has.
 */
import { holdOwnerTheme, type HeldTheme, type HoldLook } from "@adminiumjs/skin-kit";

import { isLook, LOOKS } from "./looks.ts";

/** The studio's own colours, light and dark, as `tokens.css` sets them (`brand.test.ts` holds the two together). */
export const STUDIO_LOOK: HoldLook = {
  tokens: {
    light: {
      "--bg": "#f6f6f8",
      "--surface": "#ffffff",
      "--surface-2": "#fafafa",
      "--surface-3": "#f1f1f4",
      "--border-control": "#84848f",
      "--fg": "#191920",
      "--fg-muted": "#4a4a54",
      "--fg-subtle": "#5a5a65",
      "--accent-fg": "#ffffff",
      "--accent-2": "#9f5307",
      "--accent-2-fg": "#ffffff",
      "--pos": "#0b7d59",
      "--warn": "#a95800",
      "--danger": "#cf273c",
      "--info": "#1c59e0",
    },
    dark: {
      "--bg": "#0a0a0d",
      "--surface": "#141419",
      "--surface-2": "#1a1a20",
      "--surface-3": "#24242c",
      "--border-control": "#8b8b96",
      "--fg": "#f4f4f6",
      "--fg-muted": "#b7b7c3",
      "--fg-subtle": "#a1a1ad",
      "--accent-fg": "#0f0f14",
      "--accent-2": "#e6a24e",
      "--accent-2-fg": "#0f0f14",
      "--pos": "#3ecf8e",
      "--warn": "#e0a458",
      "--danger": "#ff7b7b",
      "--info": "#6ea8ff",
    },
  },
  accent: { light: "#9f5307", dark: "#e6a24e" },
};

export interface OwnerBrand {
  accent: string | null;
  accent_dark: string | null;
}

type Pair = { accent: string; fg: string };

/** The owner's accent as held, with the words drawn on it, per theme; null when the owner typed none that holds. */
export function heldAccent(owner: OwnerBrand | null, lookOrId: HoldLook | string | null = STUDIO_LOOK): { light: Pair; dark: Pair } | null {
  // Held to the grounds of the look worn: the studio's own, or one of its built-in looks.
  const look = typeof lookOrId === "string" ? (isLook(lookOrId) ? LOOKS[lookOrId] : STUDIO_LOOK) : (lookOrId ?? STUDIO_LOOK);
  const held: HeldTheme = holdOwnerTheme(look, { accent: owner?.accent ?? null, accentDark: owner?.accent_dark ?? null });
  if (held.accentPair === null) return null;
  const fg = (theme: "light" | "dark") => held.tokens[theme]["--accent-fg"] ?? look.tokens[theme]["--accent-fg"]!;
  return { light: { accent: held.accentPair.light, fg: fg("light") }, dark: { accent: held.accentPair.dark, fg: fg("dark") } };
}

/** The sheet that writes the held accent over the studio's own, on the clients' side; null when there is none. */
export function brandCss(owner: OwnerBrand | null, look: HoldLook | string | null = STUDIO_LOOK): string | null {
  const pair = heldAccent(owner, look);
  if (pair === null) return null;
  // Its tint follows it (`--accent-soft` is a share of `--accent` in tokens.css).
  const one = (p: Pair) => `--accent: ${p.accent}; --accent-fg: ${p.fg};`;
  // On the root (every token reads the accent there), one step over a look's own blocks, so the owner's accent wins.
  return [`:root:root:root:root { ${one(pair.light)} }`, `:root:root:root:root[data-theme="dark"] { ${one(pair.dark)} }`].join("\n");
}

/** Write the brand's sheet into the page; the returned function takes it out again. */
export function applyBrand(owner: OwnerBrand | null, look: HoldLook | string | null = STUDIO_LOOK): () => void {
  if (typeof document === "undefined") return () => {};
  const css = brandCss(owner, look);
  if (css === null) return () => {};
  const style = document.createElement("style");
  style.dataset["brand"] = "clients";
  style.textContent = css;
  document.head.append(style);
  return () => style.remove();
}
