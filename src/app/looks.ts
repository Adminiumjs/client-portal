/**
 * The clients' pages' built-in looks (`styles/looks.css`), as the values the owner's accent is held to (`brand.ts`):
 * each look's grounds, words and tones, light and dark. `looks.test.ts` holds them equal to the sheet.
 */
import type { HoldLook } from "@adminiumjs/skin-kit";

/** The looks a studio may pick, beside its own (`outline`, no `data-look`). */
export const LOOK_IDS = ["editorial", "atelier"] as const;
export type LookId = (typeof LOOK_IDS)[number];

export const isLook = (value: unknown): value is LookId => typeof value === "string" && (LOOK_IDS as readonly string[]).includes(value);

/** Every look the clients' pages offer, by its id as the studio stores it, in the order the Look card lists them. */
export const OFFERED_LOOKS = ["outline", ...LOOK_IDS] as const;
export type OfferedLook = (typeof OFFERED_LOOKS)[number];

export const isOfferedLook = (value: unknown): value is OfferedLook => typeof value === "string" && (OFFERED_LOOKS as readonly string[]).includes(value);

/**
 * The look a preview or throwaway server names in the clients' served config (`look`, plan 86 K2), for this page load
 * only: held here and nowhere else (no setting, no storage), so the next load wears the studio's choice again.
 */
let served: OfferedLook | null = null;

/** Take the served config's `look`: one of the offered ids, or nothing (an unknown id, a non-string or "" is ignored). */
export function takeServedLook(value: unknown): void {
  served = isOfferedLook(value) ? value : null;
}

/** The served config's look for this page load, or null. */
export const servedLook = (): OfferedLook | null => served;

/**
 * The built-in look the clients' pages wear (null: the studio's own, no `data-look`). A preview tab's unsaved look
 * (`previewed`, already in `chosen`) wins; else the served config's look for this load; else the studio's saved choice.
 */
export function wornLook(chosen: unknown, previewed: boolean, served: OfferedLook | null = servedLook()): LookId | null {
  const look = previewed || served === null ? chosen : served;
  return isLook(look) ? look : null;
}

export const LOOKS: Record<LookId, HoldLook> = {
  "editorial": {
    "tokens": {
      "light": {
        "--bg": "#f4f0e8",
        "--surface": "#fbf9f4",
        "--surface-2": "#f7f3ec",
        "--surface-3": "#ebe5d9",
        "--border-control": "#8c8270",
        "--fg": "#17150f",
        "--fg-muted": "#47423a",
        "--fg-subtle": "#57513f",
        "--accent-fg": "#ffffff",
        "--accent-2": "#1f3a5f",
        "--accent-2-fg": "#ffffff",
        "--pos": "#0a6b4c",
        "--warn": "#8c4a00",
        "--danger": "#b01e32",
        "--info": "#1a52cc"
      },
      "dark": {
        "--bg": "#12110e",
        "--surface": "#1a1915",
        "--surface-2": "#211f1a",
        "--surface-3": "#2b2822",
        "--border-control": "#8d8676",
        "--fg": "#f2eee4",
        "--fg-muted": "#c8c1b2",
        "--fg-subtle": "#ada596",
        "--accent-fg": "#17150f",
        "--accent-2": "#a9c2e3",
        "--accent-2-fg": "#12110e",
        "--pos": "#3ecf8e",
        "--warn": "#e0a458",
        "--danger": "#ff6b6b",
        "--info": "#6ea8ff"
      }
    },
    "accent": {
      "light": "#8a1d14",
      "dark": "#f2a091"
    }
  },
  "atelier": {
    "tokens": {
      "light": {
        "--bg": "#f3f5f9",
        "--surface": "#ffffff",
        "--surface-2": "#f8f9fc",
        "--surface-3": "#e9edf4",
        "--border-control": "#6e798b",
        "--fg": "#141a26",
        "--fg-muted": "#424b5b",
        "--fg-subtle": "#535d6f",
        "--accent-fg": "#ffffff",
        "--accent-2": "#ff7a5c",
        "--accent-2-fg": "#141a26",
        "--pos": "#0b7553",
        "--warn": "#985100",
        "--danger": "#c22537",
        "--info": "#1d5fbd"
      },
      "dark": {
        "--bg": "#0d1017",
        "--surface": "#151a24",
        "--surface-2": "#1b212d",
        "--surface-3": "#252c3a",
        "--border-control": "#8591a6",
        "--fg": "#eef1f7",
        "--fg-muted": "#bcc4d3",
        "--fg-subtle": "#a3acbd",
        "--accent-fg": "#0d1017",
        "--accent-2": "#ff9b80",
        "--accent-2-fg": "#0d1017",
        "--pos": "#4fd19b",
        "--warn": "#e8ad62",
        "--danger": "#ff7d7d",
        "--info": "#7fb0ff"
      }
    },
    "accent": {
      "light": "#1f46c4",
      "dark": "#91acff"
    }
  }
};
