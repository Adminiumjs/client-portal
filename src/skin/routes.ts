/**
 * The clients' side's routes, as a look may name them (N3: from the router,
 * `surface-nav.ts`, not from the manifest). A route id is a customer entry's
 * `id`, or one of the legal pages (their screens come with the legal
 * wiring). Only the pages anyone may open are routes a link may name: the
 * sign-in page and the enquiry form; a signed-in page is reached from Home,
 * never from an owner's link. Anything else follows nowhere.
 */
import { SURFACE_NAV } from "../surface-nav.ts";
import { go } from "../state/ui.ts";

const CUSTOMER = SURFACE_NAV.filter((e) => e.side === "customer");

/** The customer entries an owner's link may name: the open doors only. */
const LINKABLE = ["find", "enquire"] as const;

export const LEGAL_ROUTES = ["legal-notice", "privacy", "terms"] as const;
export type LegalRoute = (typeof LEGAL_ROUTES)[number];

/** Every route id, the router's open customer entries first. */
export const ROUTES = [...LINKABLE, ...LEGAL_ROUTES] as const;
export type RouteId = (typeof ROUTES)[number];

const isRoute = (to: string): to is RouteId => (ROUTES as readonly string[]).includes(to);

/** What following a route does, or null when it follows nowhere (the legal pages until the legal wiring). */
export function routeOf(to: string): (() => void) | null {
  if (!isRoute(to)) return null;
  const entry = CUSTOMER.find((e) => e.id === to);
  return entry === undefined ? null : () => go(entry.view);
}

export function follow(to: string): void {
  routeOf(to)?.();
}

/** The address a route reads under the surface's base: the router's own path. */
export function hrefOf(to: RouteId): string {
  const entry = CUSTOMER.find((e) => e.id === to);
  if (entry !== undefined) return entry.path === "" ? "./" : entry.path;
  return `legal/${to}`;
}
