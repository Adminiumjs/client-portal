// @vitest-environment happy-dom
/**
 * THE SKIN START-UP, AS THE CLIENTS' PAGES RUN IT (the kit's `createSkinBoot`
 * with the studio's hosts, links and no free screen):
 *
 *   - no skin in the config, or `?skin=off`: nothing is fetched, the
 *     studio's own look draws;
 *   - a skin that fits the contract is loaded and put on the page, and taken
 *     off again at once;
 *   - a skin that breaks the contract, an entry that isn't one, a file that
 *     can't be read: the studio's own look, and the reason said;
 *   - a tab shown again asks the config again: a skin taken away drops at once;
 *   - every clients' screen is a rules screen, and one nobody names is too;
 *   - the start-up is wired where it must be, and nowhere else: the clients'
 *     start on a real Adminium boots the config's skin before the first paint;
 *     the demo and the desk never boot one; the config is read for it.
 *
 * The CSS filter needs a real browser's parser: the Chromium proof draws a
 * whole package.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { checkSkin } from "@adminiumjs/skin-kit/testing";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { resolveSurfaceConfig } from "../publicConfig.ts";
import { CLIENT_VIEWS } from "../app/routes.ts";
import { CONTRACT, makeSkinBoot, SKIN } from "./kit.tsx";
import { screenName } from "./props.ts";
import { at, SMALL_BASE, smallEntry, smallSkin, standInForLayers } from "./testing.ts";

standInForLayers();

/** A fetch that serves the package's files under its base, and counts what it was asked. */
function serve(files: Record<string, string>): typeof fetch & { asked: string[] } {
  const asked: string[] = [];
  const impl = (async (input: RequestInfo | URL) => {
    const url = String(input);
    asked.push(url);
    const path = url.startsWith(SMALL_BASE) ? url.slice(SMALL_BASE.length) : null;
    const body = path === null ? undefined : files[path];
    return body === undefined ? new Response("", { status: 404 }) : new Response(body, { status: 200 });
  }) as typeof fetch & { asked: string[] };
  impl.asked = asked;
  return impl;
}

let said: string[] = [];
const log = (message: string) => said.push(message);

beforeEach(() => {
  said = [];
  at("/apps/clients/customer/");
});
afterEach(() => {
  document.documentElement.removeAttribute("data-kit-skin");
});

describe("the skin start-up", () => {
  it("fetches nothing and draws the studio's own look when the config hands no skin", async () => {
    const fetchImpl = serve({});
    const boot = makeSkinBoot({ log, loadOptions: { fetchImpl, assumeBrowser: true } });
    await boot.boot(undefined);
    await boot.boot(null);
    expect(fetchImpl.asked).toEqual([]);
    expect(boot.getState().skin).toBeNull();
  });

  it("never loads one with ?skin=off, for an owner who needs to see past it", async () => {
    at("/apps/clients/customer/?skin=off");
    const fetchImpl = serve({ "skin.json": JSON.stringify(smallSkin()) });
    const boot = makeSkinBoot({ log, loadOptions: { fetchImpl, assumeBrowser: true } });
    await boot.boot(smallEntry());
    expect(fetchImpl.asked).toEqual([]);
    expect(boot.getState().skin).toBeNull();
    expect(document.documentElement.hasAttribute("data-kit-skin")).toBe(false);
  });

  it("loads a skin that fits the contract, puts it on the page, and takes it off at once", async () => {
    expect(checkSkin(CONTRACT, smallSkin(), []).ok).toBe(true);
    const fetchImpl = serve({ "skin.json": JSON.stringify(smallSkin()) });
    const boot = makeSkinBoot({ log, loadOptions: { fetchImpl, assumeBrowser: true } });
    await boot.boot(smallEntry());
    expect(said).toEqual([]);
    expect(boot.getState().skin?.config.key).toBe("local-small-skin");
    expect(document.documentElement.getAttribute("data-kit-skin")).toBe("local-small-skin");
    const sheets = () => document.adoptedStyleSheets.map((s) => Array.from(s.cssRules, (r) => r.cssText).join("\n")).join("\n");
    // Its colours are on the page, and the studio's own derived accent tint with them (the contract's `derived`).
    expect(sheets()).toContain("#1f4b36");
    expect(sheets()).toContain("--accent-soft");
    boot.drop();
    expect(boot.getState().skin).toBeNull();
    expect(document.documentElement.hasAttribute("data-kit-skin")).toBe(false);
    expect(sheets()).not.toContain("#1f4b36");
  });

  it("draws the studio's own look for a skin that breaks the contract, and says where", async () => {
    // A prop no slot is given (a client's row behind the brand), a host the footer may not place.
    const broken = smallSkin((s) => {
      const slots = s["slots"] as Record<string, { c: unknown[] }>;
      slots["footer"]!.c.push({ t: "text", text: "{brand.email}" }, { t: "host", name: "account" });
    });
    expect(checkSkin(CONTRACT, broken, []).ok).toBe(false);
    const fetchImpl = serve({ "skin.json": JSON.stringify(broken) });
    const boot = makeSkinBoot({ log, loadOptions: { fetchImpl, assumeBrowser: true } });
    await boot.boot(smallEntry());
    expect(boot.getState().skin).toBeNull();
    expect(document.documentElement.hasAttribute("data-kit-skin")).toBe(false);
    expect(said.join(" ")).toContain("does not fit");
    // Written for another app or another major, a slot inside a screen's main, a header without the sign-out: refused too.
    for (const of of [{ app: "hotel", contract: "1.0" }, { app: "clients", contract: "2.0" }]) {
      expect(checkSkin(CONTRACT, smallSkin((s) => (s["of"] = of)), []).ok, JSON.stringify(of)).toBe(false);
    }
    expect(checkSkin(CONTRACT, smallSkin((s) => ((s["slots"] as Record<string, unknown>)["proposal"] = { t: "text", text: "x" })), []).ok).toBe(false);
    const noAccount = smallSkin((s) => {
      const header = (s["slots"] as Record<string, { c: { t: string; name?: string }[] }>)["header"]!;
      header.c = header.c.filter((b) => b.name !== "account");
    });
    expect(checkSkin(CONTRACT, noAccount, []).ok).toBe(false);
  });

  it("draws the studio's own look for an entry that isn't one, or a file that can't be read", async () => {
    const fetchImpl = serve({});
    const boot = makeSkinBoot({ log, loadOptions: { fetchImpl, assumeBrowser: true } });
    await boot.boot({ ...smallEntry(), base: "https://evil.example/apps/clients/customer/_skin/x/" });
    await boot.boot({ ...smallEntry(), data: { path: "skin.json", integrity: "none" } });
    expect(said.filter((m) => m.includes("not well-formed"))).toHaveLength(2);
    expect(fetchImpl.asked).toEqual([]);
    await boot.boot(smallEntry());
    expect(boot.getState().skin).toBeNull();
    expect(said.join(" ")).toContain("could not be read");
  });

  it("asks the config again when the tab is shown: a skin taken away drops at once", async () => {
    const fetchImpl = serve({ "skin.json": JSON.stringify(smallSkin()) });
    let next: unknown = smallEntry();
    const boot = makeSkinBoot({ log, rereadMs: 0, loadOptions: { fetchImpl, assumeBrowser: true } });
    await boot.boot(smallEntry(), async () => next);
    const shown = async () => {
      document.dispatchEvent(new Event("visibilitychange"));
      await new Promise((resolve) => setTimeout(resolve, 0));
    };
    await shown();
    expect([boot.getState().skin?.config.key, boot.getState().newer]).toEqual(["local-small-skin", false]);
    next = undefined;
    await shown();
    expect(boot.getState().skin).toBeNull();
    expect(document.documentElement.hasAttribute("data-kit-skin")).toBe(false);
  });

  it("calls every clients' screen a rules screen, and one nobody names too", () => {
    const views = [...CLIENT_VIEWS];
    for (const view of views) expect(SKIN.isRulesScreen(screenName(view)), view).toBe(true);
    expect(SKIN.isRulesScreen("something-new")).toBe(true);
  });
});

describe("where the start-up is wired", () => {
  const source = (path: string) => readFileSync(join(__dirname, "..", path), "utf8");

  it("boots the config's skin in the clients' start on a real Adminium, before the app is drawn", () => {
    const main = source("main.tsx");
    const clients = main.slice(main.indexOf("async function bootClients"), main.indexOf("async function bootDesk"));
    expect(clients).toContain("bootSkin(config.skin");
    // Before the signed-in app is drawn (the switched-off page, drawn earlier, wears the studio's own look).
    expect(clients.indexOf("bootSkin(")).toBeLessThan(clients.lastIndexOf("render(App)"));
    // The demo and the desk never boot one.
    expect(main.slice(main.indexOf("async function bootDesk")).includes("bootSkin")).toBe(false);
    expect(main.slice(0, main.indexOf("async function bootClients")).includes("bootSkin")).toBe(false);
  });

  it("reads the config's skin entry, and leaves it out when there is none", async () => {
    const doc = (skin: unknown) => ({ baseUrl: "", publishableKey: "adm_pub_x", ...(skin === undefined ? {} : { skin }) });
    const read = (body: unknown) =>
      resolveSurfaceConfig({ baked: {}, hostedCustomer: true, base: "/apps/clients/customer/", origin: "http://studio.test", fetchImpl: (async () => new Response(JSON.stringify(body))) as typeof fetch });
    expect((await read(doc(smallEntry())))?.skin).toEqual(smallEntry());
    expect(await read(doc(undefined))).not.toHaveProperty("skin");
    expect(await read(doc(null))).not.toHaveProperty("skin");
  });
});
