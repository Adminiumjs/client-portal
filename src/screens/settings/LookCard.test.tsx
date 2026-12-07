// @vitest-environment happy-dom
/**
 * THE LOOK CARD'S PACKAGE NOTE: what the card says over the look picked when the clients' pages wear a skin package
 * of the studio's own (their served `surface-config.json`, read through the desk's `skinPackage`):
 *
 *   - none worn (or nothing says, as in the demo): no note;
 *   - worn: the package's name over the look, chosen in Studio › Skins; the link there only for someone Adminium's
 *     bootstrap says manages Studio (`manifests.manage`);
 *   - chosen by the server's admin for every portal: said so, and only someone who manages Studio can change it.
 */
import { act, type ReactNode } from "react";
import { createRoot, type Root as ReactRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";

import type { DeskWrites, SkinPackage } from "../../data/ports.ts";
import type { Settings } from "../../data/types.ts";
import { I18nProvider } from "../../i18n/index.tsx";
import { setDeskWrites, useDesk } from "../../state/desk.ts";
import { PackageNote, STUDIO_SKINS } from "./LookCard.tsx";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: ReactRoot | null = null;
/** A desk that writes nothing: the note only reads. */
const before = {} as DeskWrites;

afterEach(() => {
  act(() => root?.unmount());
  root = null;
  document.body.innerHTML = "";
  setDeskWrites(before);
  useDesk.setState({ systemActions: null });
});

/** The note as drawn once the reads it makes have settled, with the package and the system actions given. */
async function noteWith(pkg: SkinPackage | null | "no read", held: string[], look: Settings["look"] | null = "atelier"): Promise<{ host: HTMLElement; asked: string[] }> {
  const asked: string[] = [];
  const writes: DeskWrites = { ...before, systemActions: async () => held };
  if (pkg === "no read") delete (writes as { skinPackage?: unknown }).skinPackage;
  else
    writes.skinPackage = async (clientsBase: string) => {
      asked.push(clientsBase);
      return pkg;
    };
  setDeskWrites(writes);
  useDesk.setState({ systemActions: null });
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const node: ReactNode = (
    <I18nProvider>
      <PackageNote look={look} />
    </I18nProvider>
  );
  await act(async () => root!.render(node));
  for (let i = 0; i < 4; i += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
  }
  return { host, asked };
}

const said = (host: HTMLElement) => (host.textContent ?? "").replace(/\s+/g, " ").trim();

describe("the look card's package note", () => {
  it("says nothing while no package is worn, or where nothing reads one (the demo)", async () => {
    const none = await noteWith(null, ["manifests.manage"]);
    expect(none.host.querySelector(".set-look-package")).toBeNull();
    expect(none.asked).toHaveLength(1);
    expect(none.asked[0]).toMatch(/\/$/);
    act(() => root?.unmount());
    root = null;
    const demo = await noteWith("no read", ["manifests.manage"]);
    expect(demo.host.querySelector(".set-look-package")).toBeNull();
  });

  it("names a package worn over the look, chosen in Studio › Skins, with the link for someone who manages Studio", async () => {
    const { host } = await noteWith({ name: "Kiln Street", server: false }, ["manifests.manage"]);
    expect(said(host)).toContain(
      "Your own skin package is worn over Atelier: Kiln Street. Its layout is the package’s; your colours and corners still apply, and its own faces stay. It is chosen in Studio › Skins.",
    );
    const link = host.querySelector<HTMLAnchorElement>("a.set-look-package-link");
    expect(link?.getAttribute("href")).toBe(STUDIO_SKINS);
    expect(link?.getAttribute("href")).toBe("/studio/add-ons#skins");
    expect(link?.target).toBe("_blank");
    expect(link?.rel).toBe("noopener");
    expect(said(host)).toContain("Open Studio › Skins");
  });

  it("draws no link for someone who doesn't manage Studio, and names the studio's own look when no built-in one is picked", async () => {
    const { host } = await noteWith({ name: "Kiln Street", server: false }, ["settings.manage"], null);
    expect(said(host)).toContain("Your own skin package is worn over the studio’s own look: Kiln Street.");
    expect(host.querySelector("a")).toBeNull();
  });

  it("says a package the server's admin chose is for every portal, and that only someone who manages Studio changes it", async () => {
    const { host } = await noteWith({ name: "Fernlight", server: true }, [], "editorial");
    expect(said(host)).toContain(
      "Fernlight was chosen by the server’s admin for every portal, over Editorial. Its layout is the package’s; your colours and corners still apply. Only someone who manages Studio can change it.",
    );
    expect(said(host)).not.toContain("It is chosen in Studio › Skins");
    expect(host.querySelector("a")).toBeNull();
  });
});
