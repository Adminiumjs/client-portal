// SPDX-License-Identifier: AGPL-3.0-only
/**
 * THE REVIEW LEDGER, ONE FILE PER LANGUAGE: `translations/status/<tag>.json`.
 *
 * Every translation is a draft until a native speaker has read it. An app kept
 * that in one file (`src/i18n/review-status.json`): a note, what each surface
 * of its words is, and per language and surface whether it was read and by
 * whom. In the folder each language has its own file, which is also where
 * `adminium words accept` records the status of each word it writes (under
 * the word's part: `{ "staff": { "<key>": { status, srcHash } } }`). So the
 * ledger keeps its surfaces under `surfaces`, a name no part has:
 *
 *   { "note": "…",
 *     "surfaces": { "screens": { "what": "…", "reviewed": false, "by": null }, … } }
 *
 * `what` says where that surface's words are now; `paths` renames the old
 * file's descriptions (a surface not named keeps its own).
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { DIR, jsonText } from './folder.mjs';

export const STATUS_DIR = `${DIR}/status`;

/** The ledger as `{ path: text }` files, from the old one-file ledger. */
export function statusFiles(ledger, { what = {} } = {}) {
  if (ledger === null || typeof ledger !== 'object' || typeof ledger.languages !== 'object' || typeof ledger.surfaces !== 'object') {
    throw new Error('The review ledger has no "surfaces" and "languages".');
  }
  const files = {};
  for (const [tag, bySurface] of Object.entries(ledger.languages)) {
    const surfaces = {};
    for (const [surface, described] of Object.entries(ledger.surfaces)) {
      const entry = bySurface[surface];
      if (entry === undefined) throw new Error(`The review ledger says nothing of ${tag}'s ${surface}.`);
      surfaces[surface] = { what: what[surface] ?? described, reviewed: entry.reviewed === true, by: entry.by ?? null };
    }
    const extra = Object.keys(bySurface).filter((surface) => !(surface in ledger.surfaces));
    if (extra.length > 0) throw new Error(`The review ledger's ${tag} names surfaces it does not describe: ${extra.join(', ')}.`);
    files[`${STATUS_DIR}/${tag}.json`] = jsonText({ ...(typeof ledger.note === 'string' ? { note: ledger.note } : {}), surfaces });
  }
  return files;
}

/**
 * The status files for the app's old ledger, or null when there is none: the folder has them already, or the app
 * kept no ledger (`config.status` not set).
 */
export function read(appDir, config) {
  if (config === undefined || config === null) return null;
  const { from, what } = config;
  const file = join(appDir, from);
  if (!existsSync(file)) return null;
  return statusFiles(JSON.parse(readFileSync(file, 'utf8')), { what });
}
