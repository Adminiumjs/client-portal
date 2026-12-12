/**
 * The message registry: the words this app ships, from `translations/`.
 *
 * The screens' words are in the folder Adminium reads (`translations/<part>/<tag>.json`):
 * `staff` (the studio's desk), `customer` (the clients' pages and the enquiry
 * form) and `shared` (the chrome both sides draw), each key in one part only.
 * This module is the only place that knows they are separate: it puts the
 * parts of a language together, which is what the runtime looks keys up in,
 * under the words people changed in Adminium.
 *
 * The clients' build carries only the `customer` and `shared` parts
 * (`runtime.ts`); every other build — the desk, which also previews the
 * clients' side, and the demo — carries all three. The surface build test
 * fails if a clients'-side module names a key outside them, or if the customer
 * bundle carries a `staff` key.
 *
 * A word is changed in the folder, never here (see "This app's words" in the
 * README); a new key goes into every language's file of its part.
 */
import { LOCALE_TAGS, type ShippedTag } from "../locales.ts";
import folderIndex from "../../../translations/index.json" with { type: "json" };
import customerAr from "../../../translations/customer/ar-EG.json" with { type: "json" };
import customerCs from "../../../translations/customer/cs-CZ.json" with { type: "json" };
import customerDa from "../../../translations/customer/da-DK.json" with { type: "json" };
import customerDe from "../../../translations/customer/de-DE.json" with { type: "json" };
import customerEn from "../../../translations/customer/en-US.json" with { type: "json" };
import customerFr from "../../../translations/customer/fr-FR.json" with { type: "json" };
import customerZhCn from "../../../translations/customer/zh-CN.json" with { type: "json" };
import customerZhTw from "../../../translations/customer/zh-TW.json" with { type: "json" };
import sharedAr from "../../../translations/shared/ar-EG.json" with { type: "json" };
import sharedCs from "../../../translations/shared/cs-CZ.json" with { type: "json" };
import sharedDa from "../../../translations/shared/da-DK.json" with { type: "json" };
import sharedDe from "../../../translations/shared/de-DE.json" with { type: "json" };
import sharedEn from "../../../translations/shared/en-US.json" with { type: "json" };
import sharedFr from "../../../translations/shared/fr-FR.json" with { type: "json" };
import sharedZhCn from "../../../translations/shared/zh-CN.json" with { type: "json" };
import sharedZhTw from "../../../translations/shared/zh-TW.json" with { type: "json" };
import staffAr from "../../../translations/staff/ar-EG.json" with { type: "json" };
import staffCs from "../../../translations/staff/cs-CZ.json" with { type: "json" };
import staffDa from "../../../translations/staff/da-DK.json" with { type: "json" };
import staffDe from "../../../translations/staff/de-DE.json" with { type: "json" };
import staffEn from "../../../translations/staff/en-US.json" with { type: "json" };
import staffFr from "../../../translations/staff/fr-FR.json" with { type: "json" };
import staffZhCn from "../../../translations/staff/zh-CN.json" with { type: "json" };
import staffZhTw from "../../../translations/staff/zh-TW.json" with { type: "json" };

type Words = Readonly<Record<string, string>>;
export type Bundle = Record<ShippedTag, Record<string, string>>;

/** One screen part, in the eight languages the app ships. */
export type PartWords = Record<ShippedTag, Words>;

/**
 * The screens' parts, each in the eight languages: what the builds and the tests read. Three constants rather than
 * one object, so the clients' build, which names two, carries nothing of the third.
 */
export const SHARED: PartWords = { "en-US": sharedEn, "de-DE": sharedDe, "fr-FR": sharedFr, "da-DK": sharedDa, "cs-CZ": sharedCs, "ar-EG": sharedAr, "zh-CN": sharedZhCn, "zh-TW": sharedZhTw };
export const CUSTOMER: PartWords = { "en-US": customerEn, "de-DE": customerDe, "fr-FR": customerFr, "da-DK": customerDa, "cs-CZ": customerCs, "ar-EG": customerAr, "zh-CN": customerZhCn, "zh-TW": customerZhTw };
export const STAFF: PartWords = { "en-US": staffEn, "de-DE": staffDe, "fr-FR": staffFr, "da-DK": staffDa, "cs-CZ": staffCs, "ar-EG": staffAr, "zh-CN": staffZhCn, "zh-TW": staffZhTw };

/** One lookup table per language, the named parts put together (no key is in two). */
export function bundleOf(parts: readonly PartWords[]): Bundle {
  return Object.fromEntries(LOCALE_TAGS.map((tag) => [tag, Object.assign({}, ...parts.map((part) => part[tag])) as Record<string, string>])) as Bundle;
}

/**
 * Every part's words, for the build (the nav labels Adminium shows) and the
 * tests. The page itself looks keys up in `RUNTIME_MESSAGES` (`runtime.ts`).
 * Marked pure so a bundle that never reads it drops it, and the parts with it.
 */
export const MESSAGES: Bundle = /*#__PURE__*/ bundleOf([SHARED, CUSTOMER, STAFF]);

/**
 * The keys nobody may change in the languages the app ships (`translations/index.json`, `locked`): the sentence a
 * client ticks to accept and sign. A server refuses an edit to them there; the page ignores one too.
 */
export const LOCKED: ReadonlySet<string> = new Set(folderIndex.locked);

/** Keys are typed off English — the source of truth — so a typo is a compile error. */
export type MessageKey = keyof typeof sharedEn | keyof typeof customerEn | keyof typeof staffEn;
