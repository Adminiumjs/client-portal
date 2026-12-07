/**
 * THE STUDIO'S LOOK, PREVIEWED: the desk's Look card (Settings) opens the clients' pages in a new tab with the
 * manager's unsaved line, accent and look, marked "Preview: not live" (`../components/PreviewBand.tsx`).
 *
 * How the values get there, and why no client ever sees them, is the skin kit's handshake
 * (`@adminiumjs/skin-kit/preview`): the tab opens at the clients' own address with a one-time number in its fragment
 * (never sent to a server), asks the window that opened it, and takes values only from that window, only from an
 * origin the served config trusts (the page's own and the Adminium it talks to), only with its number. Each value goes
 * through the same check (`PREVIEW_SHAPE`); the tab then draws them as it draws the saved row, in its own memory
 * only. "Make it live" asks the desk to save, as its own button does.
 *
 */
import { createPreviewHost, startPreview, type PreviewHost, type PreviewShape, type PreviewTab, type PreviewWindow } from "@adminiumjs/skin-kit/preview";
import { create } from "zustand";

import type { PublicStudio } from "../data/ports.ts";

type Settings = NonNullable<PublicStudio["settings"]>;
import { usePortal } from "../state/portal.ts";
import { isLook } from "./looks.ts";

/** The settings the Look card changes: the line under the studio's name, its accent pair and its look. */
export const LOOK_COLUMNS = ["tagline", "accent", "accent_dark", "look"] as const;
export type LookColumn = (typeof LOOK_COLUMNS)[number];
export type LookValues = { [K in LookColumn]: string | null };

const HEX = /^#[0-9a-fA-F]{6}$/;
const text = (max: number) => (v: string | boolean | null) => v === null || (typeof v === "string" && v.length <= max);
const colour = (v: string | boolean | null) => v === null || v === "" || (typeof v === "string" && HEX.test(v));

/** What a preview may carry, each value checked as the saved row's would be. */
export const PREVIEW_SHAPE: PreviewShape = {
  prefix: "clients-look-preview",
  columns: {
    tagline: text(60),
    accent: colour,
    accent_dark: colour,
    look: (v) => v === null || v === "" || v === "outline" || isLook(v),
  },
};

/** The values a preview's check takes, the rest left as saved. */
export function checkedLook(values: Readonly<Record<string, string | boolean | null>>): Partial<LookValues> {
  const out: Partial<LookValues> = {};
  for (const column of LOOK_COLUMNS) {
    const value = values[column];
    if (value === undefined || PREVIEW_SHAPE.columns[column]?.(value) !== true) continue;
    out[column] = value === "" ? null : (value as string | null);
  }
  return out;
}

// ── the clients' tab ───────────────────────────────────────────────────────

export interface Preview {
  state: "shown" | "saving" | "live" | "failed";
}

export const usePreview = create<{ preview: Preview | null }>(() => ({ preview: null }));

let tab: PreviewTab | null = null;
/** The demo's preview, in the page itself: its own "Make it live" and "Close preview". */
let local: { makeLive: () => Promise<boolean>; close: () => void } | null = null;
/** The saved settings, to draw again when a demo preview closes. */
let saved: NonNullable<PublicStudio["settings"]> | null = null;

/** Whether the preview worn in this tab carries a look: the manager's unsaved look wins over the served config's. */
let lookPreviewed = false;
export const previewsLook = (): boolean => lookPreviewed;

/** Draw a preview's checked values over the saved row, in this tab only (once the studio's row has loaded). */
function wear(values: Readonly<Record<string, string | boolean | null>>): void {
  const look = checkedLook(values);
  if (usePortal.getState().studio?.settings == null) {
    const off = usePortal.subscribe((s) => {
      if (s.studio?.settings == null) return;
      off();
      wear(values);
    });
    return;
  }
  usePortal.setState((s) => {
    if (s.studio === null || s.studio.settings === null) return {};
    saved ??= s.studio.settings;
    lookPreviewed = "look" in look;
    return { studio: { ...s.studio, settings: { ...saved, ...look } as Settings } };
  });
}

/** The fragment as the page opened: the page's own router rewrites the address, and the preview must outlive that. */
const OPENED_WITH = typeof window === "undefined" ? "" : window.location.hash;

/**
 * Listen for the desk's values when this tab is a preview it opened; nothing at all otherwise. `origins` are the
 * page's own and the Adminium's it talks to, from the served config, never from the address.
 */
export function startLookPreview(origins: readonly string[], win?: PreviewWindow, hash: string = win === undefined ? OPENED_WITH : win.location.hash): boolean {
  tab?.stop();
  tab = startPreview(
    PREVIEW_SHAPE,
    {
      origins,
      onValues: (values) => {
        wear(values.settings);
        usePreview.setState((s) => ({ preview: { state: s.preview?.state === "saving" ? "saving" : "shown" } }));
      },
      onSaved: (ok) => usePreview.setState((s) => (s.preview === null ? {} : { preview: { state: ok ? "live" : "failed" } })),
    },
    win,
    hash,
  );
  return tab !== null;
}

/** "Make it live": the desk saves the values as its own button does, and says so. */
export function askMakeLive(): void {
  if (usePreview.getState().preview === null) return;
  usePreview.setState({ preview: { state: "saving" } });
  if (local !== null) {
    void local.makeLive().then(
      (ok) => usePreview.setState({ preview: { state: ok ? "live" : "failed" } }),
      () => usePreview.setState({ preview: { state: "failed" } }),
    );
    return;
  }
  tab?.askLive();
}

/** "Close preview": the tab closes; in the demo, the saved look again and back to the desk's Look screen. */
export function closePreview(): void {
  if (local !== null) {
    const back = local.close;
    stopPreview();
    back();
    return;
  }
  window.close();
}

/** The demo, and tests: show a preview's values in place, with the demo's own "Make it live" and "Close preview". */
export function showPreview(values: Readonly<Record<string, string | boolean | null>>, here: { makeLive: () => Promise<boolean>; close: () => void }): void {
  local = here;
  wear(values);
  usePreview.setState({ preview: { state: "shown" } });
}

/** The saved look again, and no preview. */
export function stopPreview(): void {
  tab?.stop();
  tab = null;
  local = null;
  lookPreviewed = false;
  if (saved !== null) {
    const back = saved;
    usePortal.setState((s) => (s.studio === null ? {} : { studio: { ...s.studio, settings: back } }));
  }
  saved = null;
  usePreview.setState({ preview: null });
}

// ── the desk ────────────────────────────────────────────────────────────────

/** The clients' pages beside this desk: the same install's customer mount (`…/staff/` → `…/customer/`). */
export function clientsAddress(pathname: string, origin: string): string {
  const at = pathname.lastIndexOf("/staff/");
  const base = at === -1 ? "/" : `${pathname.slice(0, at)}/customer/`;
  return `${origin}${base}`;
}

/** The desk's side of the handshake: answer the preview tabs this page opened, with the values the screen holds now. */
export function lookHost(values: () => LookValues, makeLive: () => Promise<boolean>): PreviewHost {
  return createPreviewHost(PREVIEW_SHAPE, {
    shopOrigin: window.location.origin,
    values: () => ({ settings: { ...values() }, lists: {} }),
    makeLive,
  });
}
