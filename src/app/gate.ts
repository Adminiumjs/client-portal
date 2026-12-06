/**
 * The clients' pages behind their customer surface's gate, with the engine's own module
 * (`@adminiumjs/public-client/gate`, Adminium 0.3.91): one gate per page, set from the served config's surface
 * (closed while the owner has it switched off) and moved by every refusal the public client hears for the surface's
 * own reason (`onSurfaceRefused: GATE.refused`).
 *
 * Behind the sign-in gate the page draws its own sign-in (`find`, and a link's landing); behind a closed surface or a
 * list the client is not on, the gated screen, which says how to reach the studio. The legal pages and "Cancel a
 * contract" stay open behind every gate (they answer on every surface).
 */
import { createGate, drawnView, gateOfSurface, type Gate, type ServedSurface } from "@adminiumjs/public-client/gate";
import { useSyncExternalStore } from "react";

import type { ClientView } from "./routes.ts";

export const GATE = createGate();

/** The screens the clients' pages still draw behind each gate. */
export const OPEN_PAST_GATE: Readonly<Record<Gate, readonly string[]>> = {
  closed: ["legal", "cancel"],
  "sign-in": ["legal", "cancel", "find", "link", "expired"],
  "not-member": ["legal", "cancel", "find"],
};

/** Put the page behind the gate its served surface asks for (none for an open one, or a config that names none). */
export const gateFromSurface = (surface: ServedSurface | null | undefined): void => GATE.set(gateOfSurface(surface ?? null));

export const useGate = (): Gate | null => useSyncExternalStore(GATE.subscribe, GATE.now, () => null);

/** The screen the page draws: the one asked for, or the gate's while the visitor may not see it. */
export const shownView = (view: ClientView, gate: Gate | null): ClientView => drawnView<ClientView>(view, gate, OPEN_PAST_GATE, { signIn: "find", gate: "gated" });
