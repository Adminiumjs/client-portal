// SPDX-License-Identifier: AGPL-3.0-only
/**
 * MOVES AN APP'S WORDS INTO ITS `translations/` FOLDER, AND KEEPS IT IN ORDER.
 *
 *   node scripts/words/convert.mjs            write the folder
 *   node scripts/words/convert.mjs --check    write nothing; exit 1 when the folder is not what it would write
 *
 * The first run reads the words where the app kept them (`config.mjs` names
 * the layouts) and writes `translations/`: the screens' words in `staff`,
 * `customer` and `shared` by where each key is shown (`parts.mjs`), the
 * manifest's labels in `manifest` keyed by their English, `index.json`, and
 * the review ledger as `translations/status/<tag>.json`. Once the old modules
 * are gone the folder is its own source: a run reads it back, files each
 * screen key by where it is shown now, and writes it again, so a second run
 * changes nothing, and a key a screen starts showing on the other side moves
 * to `shared`.
 *
 * The codemods, one per layout an app has kept its words in:
 *
 *   `areas`          `src/i18n/strings/<area>.ts`, every language in one module   area-modules.mjs
 *   `english-keyed`  `src/manifest/words*.ts`, labels keyed by their English        manifest-labels.mjs
 *
 * Which part a key goes to is where it is shown (`parts.mjs`), or, when the
 * config names `areaParts`, the area it was written in (`partsByArea`).
 *
 * It never decides a word: two sources giving one key two texts stop it. A `|`
 * word is written with its language's plural categories (`pipe.mjs`), each
 * given the form the app showed for it before.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import * as areaModules from './area-modules.mjs';
import { DIR, ENGLISH, PARTS, folderFiles, readFolder, writeFolder } from './folder.mjs';
import * as manifestLabels from './manifest-labels.mjs';
import { partsFromSource } from './parts.mjs';
import { inLanguagesForms } from './pipe.mjs';
import * as status from './status.mjs';

const SCREEN_PARTS = PARTS.filter((part) => part !== 'manifest');

const LAYOUTS = {
  screens: { areas: areaModules.read },
  manifest: { 'english-keyed': manifestLabels.read },
};

/** The screens' words from the folder, as one `{ tag: { key: text } }` (part by part, each in its own order). */
function screenWordsOf(folder) {
  const words = {};
  for (const part of SCREEN_PARTS) {
    for (const [tag, own] of Object.entries(folder?.words[part] ?? {})) Object.assign((words[tag] ??= {}), own);
  }
  return words;
}

/**
 * Each key's part by the area it was written in, for an app whose config says
 * which (`areaParts: { areas: { <area>: <part> }, other: <part> }`), instead of
 * by where it is named. Once the old modules are gone, a key stays in the part
 * the folder has it in.
 */
export function partsByArea(keys, fromModules, folder, { areas, other }) {
  const part = {};
  for (const key of keys) {
    if (fromModules !== null) {
      part[key] = areas[fromModules.areaOf[key]] ?? other;
      continue;
    }
    const held = SCREEN_PARTS.find((name) => key in (folder?.words[name]?.[ENGLISH] ?? {}));
    if (held === undefined) throw new Error(`"${key}" is in no part of translations/.`);
    part[key] = held;
  }
  for (const [key, into] of Object.entries(part)) if (!SCREEN_PARTS.includes(into)) throw new Error(`"${key}" would go to "${into}", which is not a screen part.`);
  return { part };
}

/**
 * What the folder should hold: `{ path: text }` under the app, the status
 * files among them, plus what was read (for a report or a test).
 */
export async function plan(appDir, config) {
  const folder = readFolder(appDir);
  const readScreens = LAYOUTS.screens[config.screens.layout];
  const readManifest = LAYOUTS.manifest[config.manifest.layout];
  if (readScreens === undefined) throw new Error(`No codemod reads the screens' layout "${config.screens.layout}".`);
  if (readManifest === undefined) throw new Error(`No codemod reads the manifest's layout "${config.manifest.layout}".`);

  const fromModules = await readScreens(appDir, config.screens);
  // Words read from the old modules take their language's plural forms; the folder's have them already.
  const screens = fromModules === null ? screenWordsOf(folder) : inLanguagesForms(fromModules.words, fromModules.words[ENGLISH] ?? {}, config.pluralOrder ?? {});
  const manifest = (await readManifest(appDir, config.manifest)) ?? folder?.words.manifest ?? {};
  const keys = Object.keys(screens[ENGLISH] ?? {});
  if (keys.length === 0) throw new Error('There are no screen words: neither the old modules nor translations/ hold any.');

  const { part } = config.areaParts === undefined ? partsFromSource(appDir, keys, config) : partsByArea(keys, fromModules, folder, config.areaParts);
  const words = {};
  for (const [tag, own] of Object.entries(screens)) {
    for (const [key, text] of Object.entries(own)) {
      const into = part[key];
      if (into === undefined) throw new Error(`"${key}" (${tag}) is not in the English.`);
      ((words[into] ??= {})[tag] ??= {})[key] = text;
    }
  }
  if (Object.keys(manifest[ENGLISH] ?? {}).length > 0) words.manifest = manifest;

  // What a person set in index.json stays; a first run takes the config's.
  const kept = folder?.index ?? config;
  const files = folderFiles(words, { plural: config.plural, locked: kept.locked ?? [], sensitive: kept.sensitive ?? [], accessibleNames: kept.accessibleNames ?? [] });
  const statusFiles = status.read(appDir, config.status) ?? existingStatus(appDir);
  return { files: { ...files, ...statusFiles }, words, part, fromModules: fromModules !== null };
}

/** The status files the folder has now, as they are. */
function existingStatus(appDir) {
  const dir = join(appDir, status.STATUS_DIR);
  if (!existsSync(dir)) return {};
  return Object.fromEntries(readdirSync(dir).sort().map((name) => [`${status.STATUS_DIR}/${name}`, readFileSync(join(dir, name), 'utf8')]));
}

/** Every file under `translations/` now, as `{ path: text }`. */
function filesOnDisk(appDir) {
  const out = {};
  const root = join(appDir, DIR);
  if (!existsSync(root)) return out;
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else out[relative(appDir, path).split(sep).join('/')] = readFileSync(path, 'utf8');
    }
  };
  walk(root);
  return out;
}

/** The paths that differ between what the folder should hold and what it holds: changed, missing or extra. */
export function drift(appDir, files) {
  const disk = filesOnDisk(appDir);
  const paths = [...new Set([...Object.keys(files), ...Object.keys(disk)])].sort();
  return paths.filter((path) => files[path] !== disk[path]);
}

/** Writes the folder: the parts and the index replaced, the status files written. */
export function write(appDir, files) {
  const statusPrefix = `${status.STATUS_DIR}/`;
  writeFolder(appDir, Object.fromEntries(Object.entries(files).filter(([path]) => !path.startsWith(statusPrefix))));
  for (const [path, text] of Object.entries(files)) {
    if (!path.startsWith(statusPrefix)) continue;
    const file = join(appDir, path);
    mkdirSync(join(file, '..'), { recursive: true });
    writeFileSync(file, text);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const appDir = resolve(fileURLToPath(new URL('../..', import.meta.url)));
  const { default: config } = await import('./config.mjs');
  const { files, words, fromModules } = await plan(appDir, config);
  if (process.argv.includes('--check')) {
    const behind = drift(appDir, files);
    if (behind.length > 0) {
      console.error(`translations/ is not what \`node scripts/words/convert.mjs\` writes:\n  ${behind.join('\n  ')}`);
      process.exitCode = 1;
    } else {
      console.log('translations/ is in order.');
    }
  } else {
    write(appDir, files);
    const counts = Object.entries(words).map(([part, byTag]) => `${part} ${String(Object.keys(byTag[ENGLISH] ?? {}).length)}`);
    console.log(`translations/ written from ${fromModules ? 'the old modules' : 'itself'}: ${counts.join(', ')} English word(s).`);
  }
}
