/**
 * The clients' side's `Slot`: `<Slot id="header" props={…} />` draws the look
 * in force's drawing of a slot (the studio's own, `outline.tsx`, until a skin
 * is worn), inside a `display: contents` wrapper that carries `data-slot`.
 */
import { makeSlot } from "@adminiumjs/skin-kit/react";
import type { ComponentType } from "react";

import { useI18n, type TFunction } from "../i18n/index.tsx";
import { OUTLINE } from "./outline.tsx";
import type { SlotId, SlotProps } from "./props.ts";

/** Each slot's own words, in the client's language. */
export const WORDS: { [K in SlotId]: (t: TFunction) => SlotProps[K]["t"] } = {
  announcement: (t) => ({ label: t("portal.announcement") }),
  header: (t) => ({ portal: t("nav.portal") }),
  footer: (t) => ({ email: t("portal.email"), phone: t("portal.phone") }),
};

const useT = (): TFunction => useI18n().t;
const useDrawing = <K extends SlotId>(id: K): ComponentType<SlotProps[K]> => OUTLINE[id] as unknown as ComponentType<SlotProps[K]>;

export const Slot = makeSlot<SlotProps, TFunction>({ className: "portal-slot-in", words: WORDS, useT, useDrawing });
