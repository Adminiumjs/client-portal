// @vitest-environment happy-dom
/**
 * A SERVED LOOK (plan 86 K2): a preview or throwaway server names one of the
 * clients' pages' built-in looks in their `surface-config.json` (`look`), and
 * the pages wear it for that load instead of the studio's choice:
 *
 *   - each offered id is read from the config and worn (the page's
 *     `data-look`, none for the studio's own);
 *   - an unknown id, a non-string or "" is ignored: the studio's choice stays;
 *   - nothing is stored: no setting written, nothing in local or session
 *     storage, and the next load (nothing served) wears the choice again;
 *   - a preview tab's unsaved look still wins over it.
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import ClientFrame from "../components/ClientFrame.tsx";
import { I18nProvider } from "../i18n/index.tsx";
import { resolveSurfaceConfig } from "../publicConfig.ts";
import { loadStudio, usePortal } from "../state/portal.ts";
import { useUi } from "../state/ui.ts";
import { fakeStudio, tableOf, type FakeStudio } from "../testing/fakeStudio.ts";
import { showPreview, stopPreview } from "./lookPreview.ts";
import { OFFERED_LOOKS, servedLook, takeServedLook, wornLook, type OfferedLook } from "./looks.ts";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let studio: FakeStudio;
let root: Root | null = null;
let host: HTMLElement | null = null;

/** The clients' config as a preview server serves it, with `look` as given. */
async function served(look: unknown) {
  const fetchImpl = (async () => new Response(JSON.stringify({ baseUrl: "", publishableKey: "adm_pub_k.s", look }), { status: 200 })) as unknown as typeof fetch;
  const config = await resolveSurfaceConfig({ baked: {}, hostedCustomer: true, base: "/apps/clients/customer/", origin: "https://clients.example.test", fetchImpl });
  if (config === null) throw new Error("no config read");
  return config;
}

/** The studio's saved look (null: its own), as the desk's Look card stores it. */
async function choose(chosen: OfferedLook | null): Promise<void> {
  studio.world.setLook(chosen as string);
  await loadStudio(true);
  expect(usePortal.getState().studio?.settings?.look ?? null).toBe(chosen);
}

/** The page loading as `bootClients` does it: the config's look taken, then the clients' frame drawn. */
async function load(look: unknown): Promise<void> {
  takeServedLook((await served(look)).look);
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => {
    root!.render(
      <I18nProvider>
        <ClientFrame>
          <p>page</p>
        </ClientFrame>
      </I18nProvider>,
    );
  });
}

async function unload(): Promise<void> {
  await act(async () => root?.unmount());
  root = null;
  host?.remove();
  host = null;
}

/** The look the page wears: its `data-look`, none for the studio's own. */
const worn = (): OfferedLook => (document.documentElement.dataset["look"] as OfferedLook | undefined) ?? "outline";

beforeEach(async () => {
  localStorage.clear();
  sessionStorage.clear();
  studio = await fakeStudio();
  useUi.setState({ persona: "client", view: "home", theme: "light" });
  studio.writes.length = 0;
});

afterEach(async () => {
  await unload();
  stopPreview();
  takeServedLook(undefined);
  localStorage.clear();
  sessionStorage.clear();
  delete document.documentElement.dataset["look"];
});

describe("the served config's look", () => {
  it("offers the studio's own look and its built-in ones, by the ids the studio stores", () => {
    expect(OFFERED_LOOKS).toEqual(["outline", "editorial", "atelier"]);
  });

  for (const id of OFFERED_LOOKS) {
    it(`wears ${id} when the config names it, over the studio's choice`, async () => {
      // The studio chose another look, so wearing the served one shows.
      const chosen: OfferedLook = id === "atelier" ? "editorial" : "atelier";
      await choose(chosen);
      expect((await served(id)).look).toBe(id);
      await load(id);
      expect(worn()).toBe(id);
    });
  }

  it("ignores an unknown id, a non-string and an empty string: the studio's choice stays", async () => {
    for (const look of ["glitter", "Atelier", " atelier", 3, true, "", null, ["atelier"], { id: "atelier" }]) {
      expect((await served(look)).look, JSON.stringify(look)).toBeUndefined();
      takeServedLook(look);
      expect(servedLook(), JSON.stringify(look)).toBeNull();
    }
    await choose("editorial");
    await load("glitter");
    expect(worn()).toBe("editorial");
  });

  it("stores nothing: no setting, no storage, and the next load wears the choice again", async () => {
    await choose("editorial");
    studio.writes.length = 0;
    await load("atelier");
    expect(worn()).toBe("atelier");
    // The studio's choice is untouched, and nothing was written for it.
    expect(studio.writes).toEqual([]);
    expect(tableOf(studio, "settings")[0]?.["look"]).toBe("editorial");
    expect(usePortal.getState().studio?.settings?.look).toBe("editorial");
    // Nothing the page kept for the tab or the browser names the served look.
    for (const store of [localStorage, sessionStorage]) {
      for (let i = 0; i < store.length; i += 1) {
        const key = store.key(i)!;
        expect(`${key}=${store.getItem(key)}`).not.toMatch(/atelier/i);
      }
    }
    // The next page load: a config with no look leaves nothing behind, and the choice is worn.
    await unload();
    await load(undefined);
    expect(servedLook()).toBeNull();
    expect(worn()).toBe("editorial");
  });

  it("is passed over by a preview tab's unsaved look, which wins over it", async () => {
    await choose("editorial");
    const here = { makeLive: async () => true, close: () => {} };
    // The manager's unsaved Atelier over the served config's studio's own.
    showPreview({ tagline: null, accent: null, accent_dark: null, look: "atelier" }, here);
    await load("outline");
    expect(worn()).toBe("atelier");
    await unload();
    // The manager's unsaved studio's own (the card sends null for it) over the served Atelier.
    showPreview({ tagline: null, accent: null, accent_dark: null, look: null }, here);
    await load("atelier");
    expect(worn()).toBe("outline");
    await unload();
    // The preview closed: the served look again, over the saved choice.
    stopPreview();
    await load("atelier");
    expect(worn()).toBe("atelier");
    // As a rule: preview, then served, then saved.
    expect(wornLook("editorial", true, "atelier")).toBe("editorial");
    expect(wornLook(null, true, "atelier")).toBeNull();
    expect(wornLook("editorial", false, "atelier")).toBe("atelier");
    expect(wornLook("editorial", false, "outline")).toBeNull();
    expect(wornLook("editorial", false, null)).toBe("editorial");
  });
});
