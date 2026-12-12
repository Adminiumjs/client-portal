// SPDX-License-Identifier: AGPL-3.0-only
/**
 * THE FOLDER AGAINST THE OLD MODULES, WORD FOR WORD.
 *
 *   node scripts/words/compare.mjs
 *
 * Run before the old modules are deleted (their test does, in the commit that
 * writes the folder). Every key and every language the old modules have is in
 * the folder with the same words, and the folder has nothing they did not:
 *
 *   - a word without plural forms is the same text;
 *   - a `|` word shows the same form for every plural category of its language
 *     as the app's old runtime showed (`pipe.mjs`: the folder writes the
 *     language's own categories, the old table had fewer);
 *   - a manifest label is the same text, keyed by the same English.
 *
 * Prints each difference and exits 1 when there is one.
 */
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import * as areaModules from './area-modules.mjs';
import { ENGLISH, PARTS, readFolder } from './folder.mjs';
import * as manifestLabels from './manifest-labels.mjs';
import { pipeForms } from './pipe.mjs';

const SCREEN_PARTS = PARTS.filter((part) => part !== 'manifest');

/** What a `|` word shows for one plural category, read with `order` (a runtime's categories for the language). */
export function formFor(text, category, order) {
  const forms = text.split('|');
  const at = order.indexOf(category);
  return forms[at === -1 ? forms.length - 1 : Math.min(at, forms.length - 1)];
}

/** The differences between the old modules and the folder, as lines; empty when they agree. */
export async function compare(appDir, config) {
  const old = await areaModules.read(appDir, config.screens);
  const oldManifest = await manifestLabels.read(appDir, config.manifest);
  if (old === null || oldManifest === null) throw new Error('The old modules are gone: there is nothing to compare the folder with.');
  const folder = readFolder(appDir);
  if (folder === null) throw new Error('There is no translations/index.json.');
  const out = [];

  // The screens: every part's words, as one map per language, each key in one part only.
  const now = {};
  const partOf = {};
  for (const part of SCREEN_PARTS) {
    for (const key of Object.keys(folder.words[part]?.[ENGLISH] ?? {})) {
      if (key in partOf) out.push(`"${key}" is in both ${partOf[key]} and ${part}.`);
      partOf[key] = part;
    }
    for (const [tag, own] of Object.entries(folder.words[part] ?? {})) Object.assign((now[tag] ??= {}), own);
  }
  const english = old.words[ENGLISH];
  const tags = [...new Set([...Object.keys(old.words), ...Object.keys(now)])].sort();
  for (const tag of tags) {
    const was = old.words[tag] ?? {};
    const is = now[tag] ?? {};
    for (const key of Object.keys(was)) {
      if (!(key in is)) {
        out.push(`${tag} "${key}": lost.`);
        continue;
      }
      if (!english[key].includes('|')) {
        if (was[key] !== is[key]) out.push(`${tag} "${key}": was "${was[key]}", is "${is[key]}".`);
        continue;
      }
      const order = config.pluralOrder?.[tag] ?? pipeForms(tag);
      for (const category of pipeForms(tag)) {
        const before = formFor(was[key], category, order);
        const after = formFor(is[key], category, pipeForms(tag));
        if (before !== after) out.push(`${tag} "${key}" (${category}): was "${before}", is "${after}".`);
      }
    }
    for (const key of Object.keys(is)) if (!(key in was)) out.push(`${tag} "${key}": not in the old modules.`);
  }

  // The manifest's labels: the same English, the same words.
  const nowManifest = folder.words.manifest ?? {};
  for (const tag of [...new Set([...Object.keys(oldManifest), ...Object.keys(nowManifest)])].sort()) {
    const was = oldManifest[tag] ?? {};
    const is = nowManifest[tag] ?? {};
    for (const [label, text] of Object.entries(was)) if (is[label] !== text) out.push(`manifest ${tag} "${label}": was "${text}", is ${is[label] === undefined ? 'lost' : `"${is[label]}"`}.`);
    for (const label of Object.keys(is)) if (!(label in was)) out.push(`manifest ${tag} "${label}": not in the old modules.`);
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const appDir = resolve(fileURLToPath(new URL('../..', import.meta.url)));
  const { default: config } = await import('./config.mjs');
  const differences = await compare(appDir, config);
  for (const line of differences) console.error(line);
  if (differences.length > 0) process.exitCode = 1;
  else console.log('translations/ says every word the old modules said, in every language.');
}
