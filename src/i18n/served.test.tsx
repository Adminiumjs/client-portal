// @vitest-environment happy-dom
/**
 * The words people changed in Adminium, read over the app's own.
 *
 * A side's config names where the changed words are and which languages the
 * server offers. The page then offers those languages (a language the server
 * added included, which the host's language may now name), reads the changed
 * words of this side's parts once per language, lays them over the shipped
 * ones, falls back to English for a word nobody wrote, and never shows a key.
 * Plural forms are the language's own, as `Intl` names them. Nothing named,
 * nothing changes and nothing is asked.
 */
import { kitSetIn, WITHDRAWAL_BUTTONS } from "@adminiumjs/legal-kit";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { acceptWords } from "../screens/client/law.tsx";
import { earlyStart } from "../legal/texts.ts";
import { createT, I18nProvider, lookUp, pluralForm, pluralOrder, setHostLocale, useI18n } from "./index.tsx";
import { isLocaleTag, nativeName, offeredTags, resolveLocale } from "./locales.ts";
import { MESSAGES } from "./messages/index.ts";
import { changedWords, partsOfSide, servedLanguages, setServedWords } from "./served.ts";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const SWAHILI = { tag: "sw-KE", name: "Kiswahili", dir: "ltr", plurals: ["one", "other"] };
const SHIPPED = ["en-US", "de-DE", "fr-FR", "da-DK", "cs-CZ", "ar-EG", "zh-CN", "zh-TW"].map((tag) => ({ tag, name: tag, dir: tag === "ar-EG" ? "rtl" : "ltr", plurals: [] }));

/** A server answering `_words/<part>/<tag>.json` from a table, counting what it was asked. */
function server(table: Record<string, Record<string, string>>) {
  const asked: string[] = [];
  const fetchImpl = vi.fn(async (url: string | URL | Request) => {
    const at = String(url);
    asked.push(at);
    const m = /_words\/([a-z]+)\/([^/?]+)\.json/.exec(at);
    const words = m === null ? undefined : table[`${m[1]}/${decodeURIComponent(m[2]!)}`];
    return words === undefined ? new Response("<!doctype html>", { status: 404 }) : Response.json(words);
  }) as unknown as typeof fetch;
  return { fetchImpl, asked };
}

afterEach(() => {
  setServedWords(null);
  vi.unstubAllGlobals();
});

describe("the config", () => {
  it("names nothing on an older server: the app's own eight languages, no words asked", async () => {
    setServedWords({ appName: "Juniper & Lane" });
    expect(servedLanguages()).toBeNull();
    expect(offeredTags()).toEqual(["en-US", "de-DE", "fr-FR", "cs-CZ", "da-DK", "zh-CN", "zh-TW", "ar-EG"]);
    const { fetchImpl, asked } = server({});
    expect(await changedWords("de-DE", { side: "customer", fetchImpl })).toEqual({ screens: {}, legal: {} });
    expect(asked).toEqual([]);
  });

  it("offers the server's languages in its order, with its name and direction, and drops a broken entry", () => {
    setServedWords({ languages: [SHIPPED[0], { tag: "sw_KE", name: "Kiswahili", dir: "ltr", plurals: ["one", "other"] }, { tag: 7 }, { tag: "de-DE", name: "Deutsch" }, { tag: "sw-KE" }] });
    expect(offeredTags()).toEqual(["en-US", "sw-KE", "de-DE"]);
    expect(nativeName("sw-KE")).toBe("Kiswahili");
    expect(isLocaleTag("sw-KE")).toBe(true);
    expect(isLocaleTag("fr-FR")).toBe(false);
    expect(resolveLocale(["sw"])).toBe("sw-KE");
    expect(resolveLocale(["fr-FR"])).toBe("en-US");
  });

  it("serves the desk its staff and shared parts, a client's page its customer and shared parts", () => {
    expect(partsOfSide("staff")).toEqual(["staff", "shared"]);
    expect(partsOfSide("customer")).toEqual(["customer", "shared"]);
    expect(partsOfSide(null)).toEqual([]);
  });

  it("asks each part of a language once, with the version, and takes a failed ask as no change", async () => {
    setServedWords({ translations: { v: 4, base: "/apps/clients/customer/_words" } });
    const { fetchImpl, asked } = server({ "customer/de-DE": { "client.proposal.accept": "Annehmen" }, "legal/de-DE": { "buttons.acceptQuoteAndSign": "ignored by the kit" } });
    const first = await changedWords("de-DE", { side: "customer", fetchImpl });
    const again = await changedWords("de-DE", { side: "customer", fetchImpl });
    expect(again).toBe(first);
    expect(first.screens).toEqual({ "client.proposal.accept": "Annehmen" });
    expect(asked.sort()).toEqual([
      "/apps/clients/customer/_words/customer/de-DE.json?v=4",
      "/apps/clients/customer/_words/legal/de-DE.json?v=4",
      "/apps/clients/customer/_words/shared/de-DE.json?v=4",
    ]);
  });
});

describe("a word", () => {
  it("is the changed word, else the shipped one, else English, and never the key", () => {
    const words = MESSAGES;
    expect(lookUp("client.proposal.accept", "de-DE", { "client.proposal.accept": "Annehmen" }, words)).toEqual({ raw: "Annehmen", tag: "de-DE" });
    expect(lookUp("client.proposal.accept", "de-DE", {}, words)).toEqual({ raw: "Angebot annehmen", tag: "de-DE" });
    expect(lookUp("client.proposal.accept", "sw-KE", {}, words)).toEqual({ raw: "Accept proposal", tag: "en-US" });
    expect(lookUp("client.proposal.accept", "sw-KE", { "client.proposal.accept": "Kubali pendekezo" }, words)).toEqual({ raw: "Kubali pendekezo", tag: "sw-KE" });
    expect(lookUp("no.such.key", "de-DE", {}, words)).toBeNull();
    expect(createT("de-DE", words)("no.such.key" as never)).toBe("");
  });

  it("that is locked keeps the shipped words in the app's languages, and takes what was written in an added one", () => {
    expect(lookUp("client.proposal.agree", "de-DE", { "client.proposal.agree": "Passt schon" })).toEqual(lookUp("client.proposal.agree", "de-DE", {}));
    expect(lookUp("client.proposal.agree", "de-DE", {})?.raw).toBe("Ich stimme dem Umfang, den Beträgen und den Bedingungen von {studio} zu");
    expect(lookUp("client.proposal.agreeNoTerms", "en-US", { "client.proposal.agreeNoTerms": "Fine" })?.raw).toBe("I agree to the scope and the amounts");
    expect(lookUp("client.proposal.agree", "sw-KE", { "client.proposal.agree": "Ninakubali" })).toEqual({ raw: "Ninakubali", tag: "sw-KE" });
  });

  it("takes the plural forms of the language it is written in, for any tag", () => {
    expect(pluralOrder("fr-FR")).toEqual(["one", "many", "other"]);
    expect(pluralOrder("cs-CZ")).toEqual(["one", "few", "many", "other"]);
    expect(pluralOrder("sw-KE")).toEqual(["one", "other"]);
    expect(pluralOrder("not a tag")).toEqual(["other"]);
    expect(pluralForm("{count} ankara|{count} ankara", 1, "sw-KE")).toBe("{count} ankara");
    expect(pluralForm("{n} faktura|{n} faktury|{n} faktury|{n} faktur", 1.5, "cs-CZ")).toBe("{n} faktury");
  });
});

describe("the legal lines", () => {
  it("stay the kit's own in its languages, and in an added language read the written words over English", () => {
    expect(acceptWords("de-DE", { "buttons.acceptQuoteAndSign": "Unterschreiben" })).toBe("Angebot zahlungspflichtig annehmen und unterschreiben");
    expect(acceptWords("sw-KE")).toBe("Accept and sign");
    expect(acceptWords("sw-KE", { "buttons.acceptQuoteAndSign": "Kubali na utie sahihi" })).toBe("Kubali na utie sahihi");
    expect(earlyStart("sw-KE")).toBe(earlyStart("en-US"));
    expect(earlyStart("sw-KE", { earlyStart: "Anzeni kabla ya siku 14 kuisha." })).toBe("Anzeni kabla ya siku 14 kuisha.");
    expect(kitSetIn(WITHDRAWAL_BUTTONS, "withdrawalButtons", "sw-KE", { "withdrawalButtons.start": "Ghairi mkataba" })).toEqual({ start: "Ghairi mkataba", confirm: "Confirm the cancellation" });
  });
});

describe("the page", () => {
  let root: Root;
  let host: HTMLElement;
  let seen: ReturnType<typeof useI18n>;

  function Probe() {
    seen = useI18n();
    return <p>{seen.t("client.proposal.accept")}</p>;
  }

  beforeEach(() => {
    host = document.createElement("div");
    document.body.append(host);
  });
  afterEach(() => {
    act(() => root.unmount());
    host.remove();
  });

  it("opens in a language the server added, its changed words over English, and the legal kit's written words", async () => {
    const { fetchImpl } = server({ "shared/sw-KE": {}, "customer/sw-KE": { "client.proposal.accept": "Kubali pendekezo" }, "legal/sw-KE": { "buttons.acceptQuoteAndSign": "Kubali na utie sahihi" } });
    vi.stubGlobal("fetch", fetchImpl);
    setServedWords({ translations: { v: 1, base: "/_words/" }, languages: [SHIPPED[0], SWAHILI] }, "customer");
    await changedWords("sw-KE");
    setHostLocale("sw_KE");
    root = createRoot(host);
    await act(async () => root.render(<I18nProvider><Probe /></I18nProvider>));
    expect(seen.locale).toBe("sw-KE");
    expect(seen.dir).toBe("ltr");
    expect(document.documentElement.getAttribute("lang")).toBe("sw-KE");
    expect(host.textContent).toBe("Kubali pendekezo");
    expect(acceptWords(seen.locale, seen.legal)).toBe("Kubali na utie sahihi");
    // A word nobody wrote in Swahili is the English, never its key.
    expect(seen.t("client.proposal.declineOpen")).toBe(MESSAGES["en-US"]["client.proposal.declineOpen"]);
  });
});
