/**
 * The studio's legal band and pages: what shows when (product research, not legal advice).
 */
import { describe, expect, it } from "vitest";

import { NO_LEGAL, type LegalTexts } from "../../data/legal.ts";
import { bandLinks, euPartsOn, pageName } from "./legal.ts";

const WRITTEN: LegalTexts = { version: 2, publishedAt: "2026-07-01T09:00:00Z", texts: { legal_notice: "Outline Design Studio", privacy: "What we keep" }, identity: null };

describe("the legal band", () => {
  it("links nothing while the studio wrote nothing and sells to no consumer: no band at all", () => {
    expect(bandLinks({ sells_eu: false, eu_on: null }, NO_LEGAL, true, "Cancel a contract")).toEqual([]);
  });
  it("links each page the studio wrote, legal notice first", () => {
    expect(bandLinks({ sells_eu: false, eu_on: null }, WRITTEN, true, "Cancel a contract").map((l) => l.to)).toEqual(["legal-notice", "privacy"]);
  });
  it("adds the withdrawal information and Cancel a contract while the studio sells to consumers in the EU", () => {
    expect(bandLinks({ sells_eu: true, eu_on: 1 }, WRITTEN, true, "Cancel a contract").map((l) => l.to)).toEqual(["legal-notice", "privacy", "withdrawal", "cancel"]);
  });
  it("leaves Cancel a contract out on an install whose config has no door for it (V9)", () => {
    expect(bandLinks({ sells_eu: true, eu_on: 1 }, WRITTEN, false, "Cancel a contract").map((l) => l.to)).toEqual(["legal-notice", "privacy", "withdrawal"]);
  });
});

describe("the EU switch", () => {
  it("is off until the studio says yes (Q11), and reads an install that serves none (0.2.7) as off", () => {
    expect(euPartsOn(null)).toBe(false);
    expect(euPartsOn({})).toBe(false);
    expect(euPartsOn({ sells_eu: false, eu_on: null })).toBe(false);
    expect(euPartsOn({ sells_eu: true, eu_on: 1 })).toBe(true);
  });
  it("names the pages as Adminium's Studio does, and the withdrawal page by the law's title", () => {
    expect([pageName("legal-notice"), pageName("privacy"), pageName("withdrawal")]).toEqual(["Legal notice", "Privacy", "Withdrawal information"]);
  });
});
