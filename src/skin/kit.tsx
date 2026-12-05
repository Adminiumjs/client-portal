/**
 * A STUDIO'S OWN SKIN PACKAGE, WORN BY ITS CLIENTS' PAGES.
 *
 * Adminium hands an install's skin in its customer `surface-config.json`
 * (`skin`): one studio's own look, as data, written for this build's
 * contract (`public/skin-contract.json`). The start-up is the skin kit's
 * (`createSkinBoot`), the same in every app; what is the studio's is said
 * here:
 *
 *   - its hosts (`hosts.tsx`: the sign-out, light or dark and the language, never drawn off),
 *     handed as a function, read when a screen is drawn (0.3.91);
 *   - its links (a route id followed by the page's own navigation, its
 *     address under the page's mount for a new tab; a legal page's route draws
 *     its words with no link until the legal pages are there);
 *   - the screens a skin may dress: none (tier B). Every screen is a rules
 *     screen, a screen added later too.
 *
 * `bootSkin` loads the skin within the kit's budget or not at all, before the
 * first paint; `?skin=off` never loads one. Whatever fails (a package that
 * doesn't fit the contract, a file that can't be read, the budget) is said in
 * the console and the page draws the studio's own look; Studio in the
 * dashboard says the same to the owner.
 *
 * NEVER IN THE DEMO OR THE DESK: only the clients' start on a real Adminium
 * (`../main.tsx`, `bootClients`) calls it, and only with a served config.
 */
import type { SkinContract } from "@adminiumjs/skin-kit";
import { createSkinBoot, type SkinBoot, type SkinBootOptions } from "@adminiumjs/skin-kit/boot";
import type { SkinLinkProps } from "@adminiumjs/skin-kit/react";
import type { MouseEvent, ReactNode } from "react";

import CONTRACT_JSON from "../../public/skin-contract.json";
import { t } from "../i18n/ambient.ts";
import { surfaceBase } from "../urlSync.ts";
import { HOST_DRAWERS } from "./hosts.tsx";
import { FREE_CLIENT_VIEWS, screenName, type SlotId } from "./props.ts";
import { hrefOf, routeOf, ROUTES, type RouteId } from "./routes.ts";
import { WORDS } from "./slot.tsx";

/** The contract this build speaks: the same file is served beside `index.html`, where Adminium reads it. */
export const CONTRACT = CONTRACT_JSON as unknown as SkinContract;

const plainClick = (e: MouseEvent): boolean => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0);

/**
 * A skin's link. A route id the page can open is its own navigation on a plain click, and its address under the
 * page's mount otherwise (a new tab, a copied link); an address the page checked (`mailto:`, `https:`) or a part of
 * the page (`#sk-…`) is drawn as it is; a route id the page can't open now draws its words with no link.
 */
export function SkinLink({ to, external, className, label, children }: SkinLinkProps): ReactNode {
  const named = { ...(className === undefined ? {} : { className }), ...(label === undefined ? {} : { "aria-label": label }) };
  if (external || to.startsWith("#")) {
    return (
      <a href={to} {...named} {...(external ? { rel: "noopener noreferrer" } : {})}>
        {children}
      </a>
    );
  }
  const open = routeOf(to);
  if (open === null || !(ROUTES as readonly string[]).includes(to)) return <span {...named}>{children}</span>;
  const href = `${surfaceBase(window.location.pathname, import.meta.env.BASE_URL)}${hrefOf(to as RouteId).replace(/^\.\//, "")}`;
  return (
    <a
      href={href}
      {...named}
      onClick={(e) => {
        if (!plainClick(e)) return;
        e.preventDefault();
        open();
      }}
    >
      {children}
    </a>
  );
}

/** The studio's start-up: its hosts, links and the screens a skin may dress. `more` is for tests only. */
export function makeSkinBoot(more: Pick<SkinBootOptions, "loadOptions" | "log" | "onNewer" | "rereadMs"> = {}): SkinBoot {
  return createSkinBoot(CONTRACT, {
    hosts: () => HOST_DRAWERS,
    // The contract lists no icons: no slot is handed one.
    icon: () => null,
    free: FREE_CLIENT_VIEWS.map(screenName),
    viewName: screenName,
    renderLink: (props) => <SkinLink {...props} />,
    ...more,
  });
}

/** The clients' one skin start-up. */
export const SKIN: SkinBoot = makeSkinBoot();

/** Load and apply the config's skin, once, before the first paint. Never throws: any failure is the studio's own look. */
export const bootSkin = (entry: unknown, reread?: () => Promise<unknown>): Promise<void> => SKIN.boot(entry, reread);

/** A slot's own words, read as it draws, in the client's language. */
const words = (slot: string): Readonly<Record<string, string>> => (WORDS as Record<string, ((tt: typeof t) => Record<string, string>) | undefined>)[slot as SlotId]?.(t) ?? {};

/** Give every slot below the loaded skin, for this screen, in the client's language. */
export function StudioSkin({ view, language, children }: { view: string; language: string; children: ReactNode }): ReactNode {
  return (
    <SKIN.Provider view={screenName(view)} language={language} words={words}>
      {children}
    </SKIN.Provider>
  );
}
