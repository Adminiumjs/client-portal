/**
 * The studio's legal parts on the clients' pages (product research, not legal advice).
 *
 *   - THE TEXTS are the studio's own, kept by Adminium for this install (0.3.86+): a legal notice and a privacy
 *     notice, each drawn through legal-kit's small Markdown as text, never as HTML (`LegalPage.tsx`). The legal notice
 *     adds the business as Adminium serves it.
 *   - THE STUDIO'S TERMS stay its own versions of clauses: each proposal names the version it was accepted on,
 *     and the client reads it there.
 *   - WHILE THE STUDIO SELLS TO CONSUMERS IN THE EU (its settings' `eu_on`, off until it says so): the statutory
 *     withdrawal information for a service with the model form (`../../legal/texts.ts`), and "Cancel a contract".
 *   - THE BAND, after the footer on every clients' screen and never in a slot, links the pages the studio has written,
 *     and the two consumer pages while they show. Nothing to link: no band at all.
 */
import { LOCALES as KIT_LOCALES, parse, type Block, type Locale } from "@adminiumjs/legal-kit";
import { labels } from "@adminiumjs/legal-kit/manifest";

import { NO_LEGAL, type LegalKind, type LegalTexts } from "../../data/legal.ts";
import { locale } from "../../i18n/ambient.ts";
import { WITHDRAWAL_INFO } from "../../legal/texts.ts";
import type { Tag } from "../../manifest/labels.ts";

/** A legal page's address after `legal/`, and the route id a skin's link names it by. */
export const LEGAL_PAGES = ["legal-notice", "privacy", "withdrawal"] as const;
export type LegalPage = (typeof LEGAL_PAGES)[number];

/** The kind of text each page the studio writes shows (the withdrawal information is the law's). */
export const KIND_OF: Partial<Record<LegalPage, LegalKind>> = { "legal-notice": "legal_notice", privacy: "privacy" };

export const isLegalPage = (page: unknown): page is LegalPage => typeof page === "string" && (LEGAL_PAGES as readonly string[]).includes(page);

/** Where a legal page is, under the clients' mount. */
export const legalPath = (page: LegalPage): string => `legal/${page}`;

/** The page's language as the kit knows it (one of the eight; else US English). */
export const kitLocale = (): Locale => ((KIT_LOCALES as readonly string[]).includes(locale()) ? locale() : "en-US") as Locale;

/** A page's name, in the reader's language: Adminium's Studio words (the legal kit's); the law's title for the withdrawal page. */
export function pageName(page: LegalPage): string {
  if (page === "withdrawal") return WITHDRAWAL_INFO[kitLocale() as Tag].title;
  const words = labels(page === "privacy" ? "privacy" : "legalNotice");
  return words[kitLocale()] ?? words["en-US"];
}

type Served = { eu_on?: unknown; sells_eu?: unknown } | null;

/** Whether the EU's consumer parts show: the install's worked-out switch; an install that serves none (0.2.7) reads as off. */
export const euPartsOn = (settings: Served): boolean => {
  const served = settings?.eu_on;
  if (served === undefined) return settings?.sells_eu === true;
  return served !== null && served !== "" && served !== 0 && served !== "0" && served !== false;
};

/** Whether the studio wrote the text a page shows. */
export const written = (legal: LegalTexts, page: LegalPage): boolean => {
  const kind = KIND_OF[page];
  return kind !== undefined && (legal.texts[kind] ?? "").trim() !== "";
};

/** One link of the band: a legal page, or "Cancel a contract". */
export interface BandLink {
  to: LegalPage | "cancel";
  label: string;
}

/**
 * The band's links, in its order: each written page; then, while the consumer parts show, the withdrawal information
 * and (where the install's config has the door) "Cancel a contract".
 */
export function bandLinks(settings: Served, legal: LegalTexts | null | undefined, cancelOpen: boolean, cancelLabel: string): BandLink[] {
  const texts = legal ?? NO_LEGAL;
  const out: BandLink[] = (["legal-notice", "privacy"] as const).filter((page) => written(texts, page)).map((page) => ({ to: page, label: pageName(page) }));
  if (euPartsOn(settings)) {
    out.push({ to: "withdrawal", label: pageName("withdrawal") });
    if (cancelOpen) out.push({ to: "cancel", label: cancelLabel });
  }
  return out;
}

/** A text the studio wrote, as blocks; empty for none. */
export const blocksOf = (text: string | undefined): Block[] => parse(text ?? "");
