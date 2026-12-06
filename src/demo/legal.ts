/**
 * The sample studio's legal texts, as Adminium would keep them for an install (version 1): SAMPLE words, in English,
 * saying so; never a real studio's or a real body's. The demo's clients' pages draw them as a live install's.
 */
import type { LegalTexts } from "../data/legal.ts";

export const DEMO_LEGAL: LegalTexts = {
  version: 1,
  publishedAt: "2026-07-01T09:00:00Z",
  texts: {
    legal_notice: [
      "Outline is a sample studio: every name, address and number on this page is made up for the demo.",
      "",
      "## Who runs this studio",
      "Outline Design Studio (sample), 418 SE Alder Street, Portland, OR 97214.",
      "",
      "Responsible for the content: Nadia Okafor (sample).",
      "",
      "## Disputes",
      "We do not take part in dispute resolution before a consumer arbitration board (sample text).",
    ].join("\n"),
    privacy: [
      "This is a sample privacy notice for the demo. A studio writes its own in Adminium.",
      "",
      "## What we keep",
      "Your name, your company, your e-mail and phone, the proposals you accept and the work we share with you.",
      "",
      "## Why",
      "To answer your enquiry, to do the work you hire us for, to invoice it, and to keep the records the law asks of us.",
      "",
      "## How long",
      "Invoices and contracts for as long as the law asks; the rest until you ask us to delete it.",
      "",
      "## Your rights",
      "You may ask what we keep about you, have it corrected or deleted, and complain to the data protection authority.",
    ].join("\n"),
  },
  identity: { name: "Outline", address: "418 SE Alder Street, Portland, OR 97214", email: "hello@outline.example" },
};

/** The demo's legal texts: the sample's. */
export const demoLegal = (): LegalTexts => DEMO_LEGAL;
