/**
 * Every word the manifest shows a person, in the eight languages the app
 * ships.
 *
 * The manifest is written in English (`tables.ts`, `pages.ts` …) and each
 * English label is looked up in the folder Adminium reads, the `manifest`
 * part of `translations/` (one file per language, keyed by the English
 * label), when `manifest.json` is written: the build writes it, and
 * `manifest-drift.test.ts` fails when the two differ. A word is changed in the
 * folder. A label with no entry stops the write rather than shipping English
 * to seven languages: a column label that reads "Date of birth" to a Danish
 * desk is the half-translated screen this app's typed strings exist to
 * prevent.
 */
import ar from "../../translations/manifest/ar-EG.json" with { type: "json" };
import cs from "../../translations/manifest/cs-CZ.json" with { type: "json" };
import da from "../../translations/manifest/da-DK.json" with { type: "json" };
import de from "../../translations/manifest/de-DE.json" with { type: "json" };
import en from "../../translations/manifest/en-US.json" with { type: "json" };
import fr from "../../translations/manifest/fr-FR.json" with { type: "json" };
import zhCn from "../../translations/manifest/zh-CN.json" with { type: "json" };
import zhTw from "../../translations/manifest/zh-TW.json" with { type: "json" };

export const LOCALES = ["en-US", "de-DE", "fr-FR", "da-DK", "cs-CZ", "ar-EG", "zh-CN", "zh-TW"] as const;
export type Tag = (typeof LOCALES)[number];
export type Labels = Record<Tag, string>;

/** The seven languages beside English, as a translation carries them. */
export type Translation = Record<Exclude<Tag, "en-US">, string>;

type Words = Readonly<Record<string, string>>;

/** The English labels the folder has, and each other language's words for them. */
const ENGLISH: Words = en;
const WORDS: Readonly<Record<Exclude<Tag, "en-US">, Words>> = { "de-DE": de, "fr-FR": fr, "da-DK": da, "cs-CZ": cs, "ar-EG": ar, "zh-CN": zhCn, "zh-TW": zhTw };

/** English labels asked for while writing, so a missing one is reported with all the others. */
const missing = new Set<string>();

/** One label in all eight languages. */
export function l(label: string): Labels {
  if (ENGLISH[label] === undefined) {
    missing.add(label);
    return { "en-US": label } as Labels;
  }
  const out = { "en-US": label } as Labels;
  for (const tag of LOCALES) {
    if (tag === "en-US") continue;
    const word = WORDS[tag][label];
    if (word === undefined) missing.add(label);
    else out[tag] = word;
  }
  return out;
}

/** A page's other seven titles, keyed as `titles` wants them. */
export function titles(en: string): Translation {
  const { "en-US": _en, ...rest } = l(en);
  return rest;
}

/** Every English label that has no translation yet — empty before `manifest.json` may be written. */
export function untranslated(): string[] {
  return [...missing].sort();
}
