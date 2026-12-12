// SPDX-License-Identifier: AGPL-3.0-only
/**
 * CODEMOD (LAYOUT `areas`): AREA MODULES, EVERY LANGUAGE IN ONE MODULE.
 *
 * An app that keeps its screens' words in `src/i18n/strings/<area>.ts`, each
 * module exporting one object of words by language:
 *
 *   export const diner = { "en-US": { "cart.title": "Your order", … }, "de-DE": { … }, … };
 *
 * and a registry that flattens the areas into one bundle per language. This
 * reads every area in the registry's order and returns its words by language,
 * key by key in the order the English names them. It never decides a word: a
 * key two areas give two different texts is an error (the registry let the
 * later area win without a word), and a language word for a key the English
 * does not have is an error too.
 *
 * A key authored `en("…")` (not yet translated) is simply absent from the other
 * languages, so the folder lists those languages as partial.
 *
 * Which part a key goes to is not this module's: `parts.mjs` decides that from
 * where the key is used.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { ENGLISH } from './folder.mjs';

/**
 * The words of the area modules, as `{ tag: { key: text } }` in the English's
 * order, and each key's area. `areas` is the registry's order of the module
 * file names (`["shell", "diner", …]`); null when the folder is gone (the
 * words are in `translations/` already).
 */
export async function read(appDir, { dir, areas }) {
  const root = join(appDir, dir);
  if (!existsSync(root)) return null;
  const words = {};
  const areaOf = {};
  for (const area of areas) {
    const file = join(root, `${area}.ts`);
    if (!existsSync(file)) throw new Error(`${dir}/${area}.ts is in the list of areas, and there is no such file.`);
    const module = await import(pathToFileURL(file).href);
    const found = Object.entries(module).filter(([, value]) => value !== null && typeof value === 'object' && !Array.isArray(value) && typeof value[ENGLISH] === 'object');
    if (found.length !== 1) throw new Error(`${dir}/${area}.ts exports ${String(found.length)} objects of words by language, and this reads exactly one.`);
    const byTag = found[0][1];
    const english = byTag[ENGLISH];
    for (const [key, text] of Object.entries(english)) {
      if (typeof text !== 'string') throw new Error(`${dir}/${area}.ts: "${key}" is not a string in ${ENGLISH}.`);
      if (key in areaOf && words[ENGLISH][key] !== text) throw new Error(`${dir}/${area}.ts: "${key}" is "${words[ENGLISH][key]}" in ${areaOf[key]}, and "${text}" here.`);
      areaOf[key] ??= area;
      (words[ENGLISH] ??= {})[key] = text;
    }
    for (const [tag, own] of Object.entries(byTag)) {
      if (tag === ENGLISH) continue;
      for (const [key, text] of Object.entries(own)) {
        if (!(key in english)) throw new Error(`${dir}/${area}.ts: "${key}" (${tag}) is not in the area's English.`);
        if (typeof text !== 'string') throw new Error(`${dir}/${area}.ts: "${key}" is not a string in ${tag}.`);
        const held = words[tag]?.[key];
        if (held !== undefined && held !== text) throw new Error(`${dir}/${area}.ts: "${key}" (${tag}) is "${held}" already, and "${text}" here.`);
        (words[tag] ??= {})[key] = text;
      }
    }
  }
  // Every language in the English's key order, whatever order its module wrote them in.
  const order = Object.keys(words[ENGLISH] ?? {});
  for (const tag of Object.keys(words)) {
    if (tag === ENGLISH) continue;
    const own = words[tag];
    words[tag] = Object.fromEntries(order.filter((key) => key in own).map((key) => [key, own[key]]));
  }
  return { words, areaOf };
}
