/**
 * THE CLIENTS' SIDE'S SKIN SLOTS AND THEIR PROPS, AS TYPES.
 *
 * The Client Portal is tier B: its clients' side is a signed-in portal, not a
 * site, so a look draws its frame only: the owner's one line above the header
 * (the announcement), the header and the footer. Each slot is given exactly
 * the props below and nothing else, so a skin sees what the page chooses to
 * show and never the studio's rows behind it. The studio's own look
 * (`outline.tsx`) is the built-in drawing of each, from the same props.
 *
 * What is never a slot, whatever the look:
 *   - every screen's own main (sign-in, Home, a proposal, a project, a file's
 *     review, an invoice, the statement, the brief, the handover, the enquiry
 *     form): the page's, restyled through tokens only;
 *   - the press that accepts a proposal (the kit's contract button), the
 *     amounts and the lines above it, and every figure on a rules screen;
 *   - the studio's preview bar ("You are seeing Amara's view");
 *   - the legal band (the legal pages' links, after the footer; the footer's
 *     `legal` is read-only: a skin may repeat them, never replace them).
 *
 * Prop kinds, as the kit names them: text, figure, image (`{ url, alt } |
 * null`, only ever drawn through `src`), route (a route id of the page's,
 * `routes.ts`), target (a route id or a checked `https:`/`mailto:`/`tel:`
 * address). A slot's own words come as `t`, each in the client's language.
 */
import type { Figure, Image, Link as KitLink } from "@adminiumjs/skin-kit";

import type { RouteId } from "./routes.ts";

export type { Figure, Image };
export type Link = KitLink<RouteId>;

/** A slot's own words, each in the client's language. */
type Words<K extends string> = { readonly [k in K]: string };

/** The studio as its frame shows it. */
export type Brand = {
  /** The studio's name (its settings). */
  name: string;
  /** Its first letter, drawn on the accent while it has no logo. */
  mark: string;
  /** Its logo; null while it has none. */
  logo: Image;
  /** The line under its name; null while it has none. */
  tagline: string | null;
};

/** A link the owner typed (the announcement): a route id of the page's, or a checked address. */
export type Target = { label: string; to: string };

/** The page's own controls a look may place in its frame (`hosts.tsx`). */
export const HOSTS = ["account", "theme", "language"] as const;
export type HostId = (typeof HOSTS)[number];

export type SlotProps = {
  /** The owner's one line: its words, and a link to one of the page's routes or a checked address. */
  announcement: { text: string; link: Target | null; t: Words<"label"> };
  header: { brand: Brand; t: Words<"portal"> };
  footer: {
    brand: Brand;
    /** "© 2026 Outline", or null where the owner's own lines take its place. */
    line: string | null;
    /** The owner's own lines (an address, a register entry), in the © line's place; none by default. */
    lines: string[];
    /** How to reach the studio: its reply-to address (`mailto:`) and its phone (`tel:`), each when it has one. */
    contact: Target[];
    /** The legal pages that are written (read-only: the legal band after the footer always draws them). */
    legal: Link[];
    t: Words<"email" | "phone">;
  };
};

export type SlotId = keyof SlotProps;

type PropName<K extends SlotId> = Exclude<keyof SlotProps[K], "t">;

/** Every prop of every slot, by name: the contract (`public/skin-contract.json`) lists the same. */
export const SLOT_PROPS = {
  announcement: ["text", "link"],
  header: ["brand"],
  footer: ["brand", "line", "lines", "contact", "legal"],
} as const satisfies { readonly [K in SlotId]: readonly PropName<K>[] };

type Unlisted = { [K in SlotId]: Exclude<PropName<K>, (typeof SLOT_PROPS)[K][number]> }[SlotId];
export const SLOT_PROPS_COMPLETE: [Unlisted] extends [never] ? true : never = true;

export type SlotInput<K extends SlotId> = Omit<SlotProps[K], "t">;

/** The hosts each slot may place. */
export const SLOT_HOSTS: { readonly [K in SlotId]: readonly HostId[] } = {
  announcement: [],
  header: ["account", "theme", "language"],
  footer: ["theme", "language"],
};

/** The hosts a slot's drawing must place (each inner list: one of them): sign-out, light or dark, the language. */
export const REQUIRED_HOSTS: { readonly [K in SlotId]?: readonly (readonly HostId[])[] } = {
  header: [["account"], ["theme"], ["language"]],
};

/** On a rules screen only these slots draw (the frame); the screen's main is the page's own. */
export const RULES_SLOTS: readonly SlotId[] = ["header", "footer"];

/** The clients' screens where a look may draw more than the frame: none (tier B). Every other is a rules screen. */
export const FREE_CLIENT_VIEWS = [] as const;

/** A view's name as the contract writes it. */
export const screenName = (view: string): string => (view === "notfound" ? "not-found" : view === "notavailable" ? "not-available" : view);
