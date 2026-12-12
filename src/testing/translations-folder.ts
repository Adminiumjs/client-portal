// SPDX-License-Identifier: AGPL-3.0-only
/**
 * A package's `translations/` folder: the words an app, an add-on or a kit
 * ships, in one shape every package writes and every reader reads.
 *
 *   translations/index.json            what the folder holds (below)
 *   translations/<part>/<tag>.json     `{ key: text }`, one part in one language
 *
 * The parts are `staff` (screens only staff see), `customer` (screens anyone
 * may see), `shared` (both) and `manifest` (the manifest's own labels, keyed
 * by their English: a path into the manifest moves when a version inserts a
 * page, the English does not). A package without the folder is a package with
 * no words of its own, exactly as before; there is no manifest field and no
 * oldest version for it, so every server takes a package that has one.
 *
 * `index.json`:
 *
 *   format          `adminium-translations/1`
 *   english         the language the words are written in (`en-US`)
 *   languages       every language with a file, English first
 *   partial         languages not every word of which is there yet
 *   parts           which parts the package has
 *   plural          `pipe`: `"{count} item|{count} items"`, one form per
 *                   plural category of the language in CLDR order (zero, one,
 *                   two, few, many, other); `icu`: ICU MessageFormat. The
 *                   `manifest` part is plain labels either way
 *   locked          keys nobody may change (the legal words)
 *   sensitive       key prefixes read on signed-out screens: an import has to
 *                   be told it may change them
 *   accessibleNames keys a screen reader announces: never empty
 *
 * Reading is the server's (an install, an update, the editor's English) and
 * the CLI's (`adminium words check`), through one function that takes a file
 * reader, so a store package, a project folder and a folder on disk are read
 * the same way.
 */
import { createHash } from 'node:crypto';

import { validateMessage } from '@adminium/i18n/editing';
import { z } from 'zod';

export const TRANSLATIONS_DIR = 'translations';
export const TRANSLATIONS_FORMAT = 'adminium-translations/1';
export const TRANSLATION_PARTS = ['staff', 'customer', 'shared', 'manifest'] as const;
export type TranslationPart = (typeof TRANSLATION_PARTS)[number];

/** A key of a package's words: dotted segments of letters, digits, `_` and `-`. */
export const PACKAGE_WORD_KEY = /^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/;
/** The store's key column. */
export const WORD_KEY_MAX = 120;
/** A manifest label longer than this is not a label. */
export const MANIFEST_ENGLISH_MAX = 1000;
/** One part in one language. A package's words are small; a file past this is something else. */
export const WORDS_FILE_MAX_BYTES = 512 * 1024;
/** CLDR's plural categories, in the order `pipe` forms are written. */
export const PLURAL_ORDER = ['zero', 'one', 'two', 'few', 'many', 'other'] as const;

const TAG = /^[a-z]{2,3}(?:-[A-Z][a-z]{3})?(?:-(?:[A-Z]{2}|\d{3}))?$/;

const indexSchema = z
  .object({
    format: z.literal(TRANSLATIONS_FORMAT),
    english: z.string(),
    languages: z.array(z.string()).min(1).max(64),
    partial: z.array(z.string()).max(64).default([]),
    parts: z.array(z.enum(TRANSLATION_PARTS)).min(1),
    plural: z.enum(['pipe', 'icu']),
    locked: z.array(z.string().max(WORD_KEY_MAX)).max(2000).default([]),
    sensitive: z.array(z.string().min(1).max(WORD_KEY_MAX)).max(200).default([]),
    accessibleNames: z.array(z.string().max(WORD_KEY_MAX)).max(2000).default([]),
  })
  .strict();

export type TranslationsIndex = z.infer<typeof indexSchema>;

export interface FolderProblem {
  level: 'error' | 'warning';
  /** The file, under the package: `translations/staff/de-DE.json`. */
  path: string;
  key?: string;
  message: string;
}

export interface TranslationsFolder {
  index: TranslationsIndex;
  /** part → language tag → key → text. Only the files `index.json` names. */
  words: Map<TranslationPart, Map<string, Map<string, string>>>;
}

export interface ReadFolderResult {
  /** Null when the package has no folder (no `index.json`), or when `index.json` itself is wrong. */
  folder: TranslationsFolder | null;
  problems: FolderProblem[];
}

/** Reads one file of the package by its path in it; null when there is none. */
export type PackageFileReader = (path: string) => Promise<Buffer | null>;

/** A language tag of a file (`de-DE`) as the store's id (`de_DE`). */
export const storeLocaleOf = (tag: string): string => tag.replaceAll('-', '_');
/** A store id (`de_DE`) as a file's language tag (`de-DE`). */
export const fileTagOf = (locale: string): string => locale.replaceAll('_', '-');

/**
 * The store's key for a manifest label: its English, or — past the key
 * column — the start of it and a hash of all of it. The English itself is
 * kept beside the word (`source_text`).
 */
export function manifestWordKey(english: string): string {
  if (english.length <= WORD_KEY_MAX) return english;
  const hash = createHash('sha256').update(english, 'utf8').digest('hex').slice(0, 16);
  return `${english.slice(0, WORD_KEY_MAX - hash.length - 1)}#${hash}`;
}

/**
 * Where a label sits, when one English needs two translations: `nav:home`,
 * `group:sales`, `link:orders`, `part:stock`, `table:orders`, `rule:late`.
 * The package keys that word `English#id` (`Name#table:products`), and a
 * reader at that place reads it before the plain English.
 */
const SPLIT_ID = /#((?:nav|group|link|part|table|rule):[A-Za-z0-9][A-Za-z0-9._-]{0,63})$/;

/** The key of a manifest word that differs where it sits (`English#id`). */
export function splitWordKey(english: string, id: string): string {
  return `${english}#${id}`;
}

/** A manifest key's English: the key without a place it is split by. */
export function manifestEnglishOf(key: string): string {
  return key.replace(SPLIT_ID, '');
}

/** The plural forms one language writes in `pipe`, in order. */
export function pipeForms(tag: string): string[] {
  let categories: readonly string[];
  try {
    categories = new Intl.PluralRules(tag).resolvedOptions().pluralCategories;
  } catch {
    categories = ['other'];
  }
  return PLURAL_ORDER.filter((category) => categories.includes(category));
}

const placeholders = (text: string): Set<string> => new Set([...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]!));

/** What is wrong with one key of a part, or null. */
export function wordKeyProblem(part: TranslationPart, key: string): string | null {
  if (part === 'manifest') {
    if (key.trim() === '') return 'A manifest label is keyed by its English, and this one is empty.';
    if (key.length > MANIFEST_ENGLISH_MAX) return `A manifest label is at most ${String(MANIFEST_ENGLISH_MAX)} characters.`;
    return null;
  }
  if (key.length > WORD_KEY_MAX) return `A key is at most ${String(WORD_KEY_MAX)} characters.`;
  if (!PACKAGE_WORD_KEY.test(key)) return 'A key is dotted words of letters, digits, "_" and "-".';
  if (key.startsWith('addon.')) return 'A key does not start with "addon.": the package is already named by where its words are.';
  return null;
}

/** The `{name}` and `{{record.name}}` a manifest label fills in, as written. */
const fills = (text: string): Set<string> => new Set(text.match(/\{\{[^{}]+\}\}|\{[^{}]+\}/g) ?? []);

/**
 * What is wrong with one translated word against its English, in the folder's plural form. A manifest label has
 * no plural forms whatever the folder writes (`plain`): it is a label, and some fill in a row's values
 * (`{{record.name}}`), which is no message syntax.
 */
export function wordProblems(text: string, english: string, tag: string, plural: TranslationsIndex['plural'] | 'plain'): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (plural === 'plain') {
    for (const fill of fills(english)) if (!text.includes(fill)) warnings.push(`${fill} from the English is not used.`);
    for (const fill of fills(text)) if (!english.includes(fill)) errors.push(`${fill} is not in the English.`);
    return { errors, warnings };
  }
  if (plural === 'icu') {
    const result = validateMessage({ candidate: text, source: english, locale: storeLocaleOf(tag), allowEmpty: true });
    if (!result.ok) errors.push(...result.errors.map((error) => error.message));
    return { errors, warnings };
  }
  const englishForms = english.split('|');
  const forms = text.split('|');
  if (englishForms.length > 1) {
    const wanted = pipeForms(tag);
    if (forms.length !== wanted.length) errors.push(`${tag} writes ${String(wanted.length)} plural form${wanted.length === 1 ? '' : 's'} (${wanted.join('|')}), and this has ${String(forms.length)}.`);
  } else if (forms.length > 1) {
    errors.push('The English has no plural forms, so this may not have "|".');
  }
  const own = placeholders(english);
  for (const name of placeholders(text)) if (!own.has(name)) errors.push(`{${name}} is not in the English.`);
  for (const name of own) if (!text.includes(`{${name}}`)) warnings.push(`{${name}} from the English is not used.`);
  return { errors, warnings };
}

async function readJson(read: PackageFileReader, path: string, problems: FolderProblem[]): Promise<unknown> {
  const bytes = await read(path);
  if (bytes === null) return undefined;
  if (bytes.byteLength > WORDS_FILE_MAX_BYTES) {
    problems.push({ level: 'error', path, message: `The file is ${String(Math.ceil(bytes.byteLength / 1024))} KB, and a words file is at most ${String(WORDS_FILE_MAX_BYTES / 1024)} KB.` });
    return null;
  }
  try {
    return JSON.parse(bytes.toString('utf8')) as unknown;
  } catch (error) {
    problems.push({ level: 'error', path, message: `This is not JSON: ${(error as Error).message}` });
    return null;
  }
}

/**
 * Reads and checks a package's `translations/` folder. Every problem is
 * collected, not the first; a folder with errors still reads as far as it
 * can, so a check shows everything at once. A reader that installs words
 * takes `folder` only when `problems` holds no error.
 */
export async function readTranslationsFolder(read: PackageFileReader): Promise<ReadFolderResult> {
  const problems: FolderProblem[] = [];
  const indexPath = `${TRANSLATIONS_DIR}/index.json`;
  const raw = await readJson(read, indexPath, problems);
  if (raw === undefined) return { folder: null, problems };
  if (raw === null) return { folder: null, problems };
  const parsed = indexSchema.safeParse(raw);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      problems.push({ level: 'error', path: indexPath, message: `${issue.path.length > 0 ? `"${issue.path.join('.')}": ` : ''}${issue.message}` });
    }
    return { folder: null, problems };
  }
  const index = parsed.data;

  const error = (path: string, message: string, key?: string): void => void problems.push({ level: 'error', path, message, ...(key === undefined ? {} : { key }) });
  const warn = (path: string, message: string, key?: string): void => void problems.push({ level: 'warning', path, message, ...(key === undefined ? {} : { key }) });

  for (const tag of new Set([...index.languages, ...index.partial, index.english])) {
    if (!TAG.test(tag)) error(indexPath, `"${tag}" is not a language tag written as "de-DE".`);
  }
  if (index.languages[0] !== index.english) error(indexPath, `"languages" starts with the English, "${index.english}".`);
  if (new Set(index.languages).size !== index.languages.length) error(indexPath, '"languages" names a language twice.');
  if (new Set(index.parts).size !== index.parts.length) error(indexPath, '"parts" names a part twice.');
  for (const tag of index.partial) {
    if (tag === index.english) error(indexPath, 'The English cannot be partial.');
    else if (!index.languages.includes(tag)) error(indexPath, `"${tag}" is partial but not in "languages".`);
  }
  if (problems.some((problem) => problem.level === 'error')) return { folder: null, problems };

  const words = new Map<TranslationPart, Map<string, Map<string, string>>>();
  for (const part of index.parts) {
    const byTag = new Map<string, Map<string, string>>();
    words.set(part, byTag);
    for (const tag of index.languages) {
      const path = `${TRANSLATIONS_DIR}/${part}/${tag}.json`;
      const file = await readJson(read, path, problems);
      if (file === undefined) {
        error(path, `index.json lists ${tag} and the ${part} part, and this file is not there.`);
        continue;
      }
      if (file === null) continue;
      if (typeof file !== 'object' || Array.isArray(file)) {
        error(path, 'A words file is one object of key → text.');
        continue;
      }
      const map = new Map<string, string>();
      for (const [key, value] of Object.entries(file as Record<string, unknown>)) {
        if (typeof value !== 'string') error(path, 'A word is a string.', key);
        else map.set(key, value);
      }
      byTag.set(tag, map);
    }
  }

  // The English: its keys, their spelling, and no two that differ only by case (one row on MySQL).
  const allEnglishKeys = new Set<string>();
  for (const part of index.parts) {
    const english = words.get(part)?.get(index.english);
    if (english === undefined) continue;
    const path = `${TRANSLATIONS_DIR}/${part}/${index.english}.json`;
    const folded = new Map<string, string>();
    for (const [key, text] of english) {
      allEnglishKeys.add(key);
      const problem = wordKeyProblem(part, key);
      if (problem !== null) error(path, problem, key);
      if (part === 'manifest' && text !== key && text !== manifestEnglishOf(key)) error(path, 'A manifest label is keyed by its English (or by its English and where it sits, "English#table:orders"): the key starts with the text.', key);
      if (text === '') error(path, 'An English word is never empty.', key);
      const twin = folded.get(key.toLowerCase());
      if (twin !== undefined) error(path, `"${key}" and "${twin}" differ only by case, and some databases read them as one key.`, key);
      folded.set(key.toLowerCase(), key);
    }
  }
  for (const key of index.locked) if (!allEnglishKeys.has(key)) warn(indexPath, `The locked key "${key}" is in no part.`);
  for (const key of index.accessibleNames) if (!allEnglishKeys.has(key)) warn(indexPath, `The accessible name "${key}" is in no part.`);

  // Every other language against the English.
  for (const part of index.parts) {
    const english = words.get(part)?.get(index.english);
    if (english === undefined) continue;
    for (const tag of index.languages.slice(1)) {
      const own = words.get(part)?.get(tag);
      if (own === undefined) continue;
      const path = `${TRANSLATIONS_DIR}/${part}/${tag}.json`;
      for (const [key, text] of own) {
        const source = english.get(key);
        if (source === undefined) {
          error(path, 'This key is not in the English.', key);
          continue;
        }
        if (text === '') {
          if (index.accessibleNames.includes(key)) error(path, 'A screen reader announces this word: it is never empty.', key);
          else warn(path, 'An empty word shows nothing.', key);
          continue;
        }
        const checked = wordProblems(text, source, tag, part === 'manifest' ? 'plain' : index.plural);
        for (const message of checked.errors) error(path, message, key);
        for (const message of checked.warnings) warn(path, message, key);
      }
      const missing = [...english.keys()].filter((key) => !own.has(key));
      if (missing.length > 0 && !index.partial.includes(tag)) {
        error(path, `${String(missing.length)} word${missing.length === 1 ? ' is' : 's are'} missing (${missing.slice(0, 3).join(', ')}${missing.length > 3 ? ', …' : ''}). List ${tag} in "partial" while it is being translated.`);
      }
    }
  }

  return { folder: { index, words }, problems };
}

/** Whether a check found anything that stops the words being used. */
export const hasErrors = (problems: readonly FolderProblem[]): boolean => problems.some((problem) => problem.level === 'error');

/**
 * The keys a package's English has now, per part, as the store files them:
 * what an update marks the words it no longer has against.
 */
export function englishKeys(folder: TranslationsFolder): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  for (const part of folder.index.parts) {
    const english = folder.words.get(part)?.get(folder.index.english);
    if (english === undefined) continue;
    out.set(part, new Set([...english.keys()].map((key) => (part === 'manifest' ? manifestWordKey(key) : key))));
  }
  return out;
}
