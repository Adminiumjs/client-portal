// @vitest-environment happy-dom
/**
 * THE CLIENTS' PAGES DRAWN WITH A SKIN ON, held by the kit's own checks
 * (`@adminiumjs/skin-kit/testing`) over the test studio:
 *
 *   - a proposal's accept step is a rules screen: only the header and the
 *     footer draw from the skin, the main carries the kit's mark and no slot
 *     inside it, the contract button ("Accept and sign") sits outside every
 *     slot, and no kit token is set in a `style`;
 *   - with the skin dropped, the studio's own look draws the frame again.
 *
 * Whether a skin's header keeps the page's hosts readable is measured in a
 * real browser: happy-dom lays nothing out.
 */
import { contractButtonProblems, inlineTokenProblems, rulesScreenProblems } from "@adminiumjs/skin-kit/testing";
import { act } from "react";
import { createRoot, type Root as ReactRoot } from "react-dom/client";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";

import ClientFrame from "../components/ClientFrame.tsx";
import { I18nProvider } from "../i18n/index.tsx";
import Proposal from "../screens/client/Proposal.tsx";
import { loadPortal, loadStudio, setPortalPort } from "../state/portal.ts";
import { useUi } from "../state/ui.ts";
import { fakeStudio } from "../testing/fakeStudio.ts";
import { SKIN } from "./kit.tsx";
import { at, SMALL_BASE, smallEntry, smallSkin, standInForLayers } from "./testing.ts";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: ReactRoot | null = null;
let host: HTMLElement;

async function settle(): Promise<void> {
  for (let i = 0; i < 6; i += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
  }
}

/** Proposal 3 (still out) as its client sees it, the accept step open. */
async function drawAcceptStep(): Promise<void> {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => {
    root!.render(
      <I18nProvider>
        <ClientFrame>
          <Proposal />
        </ClientFrame>
      </I18nProvider>,
    );
  });
  await settle();
  const accept = Array.from(host.querySelectorAll("button")).find((b) => b.textContent?.trim() === "Accept proposal");
  expect(accept).toBeDefined();
  await act(async () => accept!.click());
  await settle();
}

const slots = (): string[] => Array.from(host.querySelectorAll("[data-slot]"), (el) => el.getAttribute("data-slot")!);

beforeAll(async () => {
  at("/apps/clients/customer/");
  standInForLayers();
  Object.assign(globalThis, { CSSLayerBlockRule: class {} });
  if (typeof Element.prototype.checkVisibility !== "function") Element.prototype.checkVisibility = () => true;
  const served = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL) => (String(input) === `${SMALL_BASE}skin.json` ? new Response(JSON.stringify(smallSkin())) : new Response("", { status: 404 }))) as typeof fetch;
  try {
    await SKIN.boot(smallEntry());
  } finally {
    globalThis.fetch = served;
  }
  expect(SKIN.getState().skin?.config.key).toBe("local-small-skin");
});

beforeEach(async () => {
  const studio = await fakeStudio();
  setPortalPort(studio.world.portal(1));
  useUi.setState((s) => ({ persona: "client", view: "proposal", preview: null, toasts: [], selected: { ...s.selected, proposal: 3 } }));
  await Promise.all([loadStudio(true), loadPortal()]);
});

afterEach(async () => {
  await act(async () => root?.unmount());
  host?.remove();
  root = null;
});

describe("the clients' pages with a skin on", () => {
  it("keeps the accept step's main the studio's own: no slot in it, the contract button outside every slot", async () => {
    await drawAcceptStep();
    expect(slots()).toEqual(["header", "footer"]);
    expect(host.querySelector("main#main")?.hasAttribute("data-kit-rules-main")).toBe(true);
    expect(host.querySelector("[data-kit-contract]")).not.toBeNull();
    expect(rulesScreenProblems(host)).toEqual([]);
    expect(contractButtonProblems(host)).toEqual([]);
    expect(inlineTokenProblems(host)).toEqual([]);
  });

  it("draws the studio's own look in the frame once the skin is dropped", async () => {
    await act(async () => SKIN.drop());
    await drawAcceptStep();
    expect(slots()).toEqual(["header", "footer"]);
    expect(host.querySelector('[data-slot="header"] .portal-header')).not.toBeNull();
    expect(contractButtonProblems(host)).toEqual([]);
  });
});
