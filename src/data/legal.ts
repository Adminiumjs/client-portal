/**
 * The studio's legal texts, as the clients' pages read them (product research, not legal advice).
 *
 * Kept by Adminium for this install (0.3.86+), written by the owner in Studio › Legal texts and published as numbered
 * versions: a legal notice and a privacy notice; and the business they name (the studio's terms stay its own versions
 * of clauses). Read with the studio's public settings, so the band
 * draws with the first paint.
 *
 * Any failure reads as none: an install on an older Adminium, or one that keeps no texts, draws no band and no page.
 */
import type { PublicClient, PublicLegalIdentity } from "@adminiumjs/public-client";

/** The kinds of text the studio writes in Studio (its terms are its own versions; the withdrawal information is the law's). */
export const LEGAL_KINDS = ["legal_notice", "privacy"] as const;
export type LegalKind = (typeof LEGAL_KINDS)[number];

/** The business the texts name, as Adminium serves it (every field optional). */
export type LegalIdentity = PublicLegalIdentity;

export interface LegalTexts {
  /** The newest published version's number; null while nothing is published. */
  version: number | null;
  /** When that version was published (ISO); null with none. */
  publishedAt: string | null;
  /** Each text the studio wrote, by kind (an empty one is not there). */
  texts: Partial<Record<LegalKind, string>>;
  identity: LegalIdentity | null;
}

export const NO_LEGAL: LegalTexts = { version: null, publishedAt: null, texts: {}, identity: null };

/** This install's texts, or none for any failure. */
export async function readLegal(client: Pick<PublicClient, "legal">): Promise<LegalTexts> {
  try {
    const read = await client.legal();
    const texts: Partial<Record<LegalKind, string>> = {};
    for (const kind of LEGAL_KINDS) {
      const body = read.texts[kind]?.body ?? "";
      if (body.trim() !== "") texts[kind] = body;
    }
    return { version: read.version, publishedAt: read.publishedAt, texts, identity: read.identity };
  } catch {
    return NO_LEGAL;
  }
}
