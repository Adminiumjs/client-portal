// SPDX-License-Identifier: AGPL-3.0-only
/**
 * A PACKAGE'S `translations/` FOLDER, AS THE CODEMODS WRITE IT.
 *
 * The add-ons' `scripts/words/folder.mjs`, kept the same so an app and an
 * add-on write the folder alike. Adminium reads a package's words from one
 * folder beside its manifest, in one format (`adminium-translations/1`):
 *
 *   translations/index.json            what the folder holds
 *   translations/<part>/<tag>.json     `{ key: text }`, one part in one language
 *
 * The parts are `staff` (screens only staff see), `customer` (screens anyone
 * may see), `shared` (both) and `manifest` (the manifest's own labels, keyed
 * by their English). A key never starts with `addon.<key>.`: where the words
 * are already says whose they are.
 *
 * Every codemod in this folder reads one way a package keeps its words today
 * and returns them as `{ part: { tag: { key: text } } }`; this module merges
 * what they return and writes the folder. It never decides a word: a key two
 * layouts give two different texts is an error, not a choice.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const FORMAT = 'adminium-translations/1';
export const ENGLISH = 'en-US';
/** The eight languages every package ships, in the order the add-ons list them. */
export const LANGUAGES = ['en-US', 'de-DE', 'fr-FR', 'da-DK', 'cs-CZ', 'ar-EG', 'zh-CN', 'zh-TW'];
export const PARTS = ['staff', 'customer', 'shared', 'manifest'];
export const DIR = 'translations';

/** A file as every words file is written: two spaces, a newline at the end. */
export const jsonText = (value) => `${JSON.stringify(value, null, 2)}\n`;

/** `addon.invoices.refuse.missing` → `refuse.missing`; a key without the prefix is returned as it is. */
export function withoutAddOnPrefix(key, addOn) {
  const prefix = `addon.${addOn}.`;
  return key.startsWith(prefix) ? key.slice(prefix.length) : key;
}

/** An empty set of words: part → tag → key → text. */
export const emptyWords = () => ({});

/**
 * Puts `from` into `into`, part by part and language by language, keeping
 * the order each key was first met in. Throws when a key already there has
 * another text: two sources disagreeing is for a person to settle.
 */
export function mergeWords(into, from, source = 'a codemod') {
  for (const [part, byTag] of Object.entries(from)) {
    if (!PARTS.includes(part)) throw new Error(`${source}: "${part}" is not a part (${PARTS.join(', ')}).`);
    into[part] ??= {};
    for (const [tag, words] of Object.entries(byTag)) {
      const own = (into[part][tag] ??= {});
      for (const [key, text] of Object.entries(words)) {
        if (typeof text !== 'string') throw new Error(`${source}: ${part}/${tag} "${key}" is not a string.`);
        if (key in own && own[key] !== text) throw new Error(`${source}: ${part}/${tag} "${key}" is "${own[key]}" already, and this says "${text}".`);
        own[key] = text;
      }
    }
  }
  return into;
}

/** The languages that have words, the English first and the rest in the add-ons' order. */
export function languagesOf(words) {
  const seen = new Set();
  for (const byTag of Object.values(words)) for (const tag of Object.keys(byTag)) seen.add(tag);
  if (!seen.has(ENGLISH)) throw new Error('There are no English words.');
  const known = LANGUAGES.filter((tag) => seen.has(tag));
  const other = [...seen].filter((tag) => !LANGUAGES.includes(tag)).sort();
  return [...known, ...other];
}

/**
 * The folder for these words: `index.json` and one file per part and
 * language, as `{ path: text }` under the package. A language missing a word
 * of a part's English is listed as partial; a part a language has no file
 * for gets an empty one, which the check reads as every word missing.
 */
export function folderFiles(words, { plural, locked = [], sensitive = [], accessibleNames = [] }) {
  if (plural !== 'pipe' && plural !== 'icu') throw new Error(`"plural" is "pipe" or "icu", not "${String(plural)}".`);
  const parts = PARTS.filter((part) => words[part] !== undefined && Object.keys(words[part][ENGLISH] ?? {}).length > 0);
  const languages = languagesOf(words);
  const partial = new Set();
  const files = {};
  for (const part of parts) {
    const english = words[part][ENGLISH];
    for (const tag of languages) {
      const own = words[part][tag] ?? {};
      if (tag !== ENGLISH && Object.keys(english).some((key) => !(key in own))) partial.add(tag);
      files[`${DIR}/${part}/${tag}.json`] = jsonText(own);
    }
  }
  const index = { format: FORMAT, english: ENGLISH, languages, partial: languages.filter((tag) => partial.has(tag)), parts, plural, locked, sensitive, accessibleNames };
  return { [`${DIR}/index.json`]: jsonText(index), ...files };
}

/** Reads a package's folder back as words and the index, or null when it has none. */
export function readFolder(packageDir) {
  const indexPath = join(packageDir, DIR, 'index.json');
  if (!existsSync(indexPath)) return null;
  const index = JSON.parse(readFileSync(indexPath, 'utf8'));
  const words = {};
  for (const part of index.parts) {
    words[part] = {};
    for (const tag of index.languages) {
      const file = join(packageDir, DIR, part, `${tag}.json`);
      if (existsSync(file)) words[part][tag] = JSON.parse(readFileSync(file, 'utf8'));
    }
  }
  return { index, words };
}

/**
 * Writes the folder, replacing what was there: every file the folder had
 * that these words do not name is removed, so a part or a language dropped
 * here is dropped on disk. `status/` (a package's review notes) is kept.
 */
export function writeFolder(packageDir, files) {
  const root = join(packageDir, DIR);
  if (existsSync(root)) {
    for (const entry of readdirSync(root, { withFileTypes: true })) {
      if (entry.name === 'status') continue;
      rmSync(join(root, entry.name), { recursive: true });
    }
  }
  for (const [path, text] of Object.entries(files)) {
    const file = join(packageDir, path);
    mkdirSync(join(file, '..'), { recursive: true });
    writeFileSync(file, text);
  }
}
