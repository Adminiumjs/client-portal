// SPDX-License-Identifier: AGPL-3.0-only
/**
 * WHICH PART A SCREEN WORD GOES TO: WHERE IT IS SHOWN.
 *
 * Adminium serves a customer side the words people changed in the `customer`
 * and `shared` parts, and a staff side `staff` and `shared`. So the part says
 * which side reads an edit: a word in `customer` that a staff screen shows too
 * would keep its old text there. This files each key by the source files that
 * name it:
 *
 *   - named only by customer files            → `customer`
 *   - named only by staff files               → `staff`
 *   - named by both, or by a file of neither  → `shared`
 *   - named by no file                        → `shared` (both sides read it)
 *
 * A file names a key when it holds the key as a string (`"cart.title"`), or a
 * template or a joined string that starts it (`` `track.step.${step}` ``,
 * `"kitchen.col." + column`): every key under that start is named there.
 * Which files are a side's is the app's to say (`config.mjs`, `sides`): a
 * path or a folder under the app. Tests, the words' own modules and the
 * folders named in `skip` name nothing.
 *
 * The same scan holds the folder to the code afterwards (`--check`): a key a
 * new screen starts showing on the other side moves to `shared`.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const SOURCE = /\.(?:ts|tsx|js|jsx|mjs)$/;
const TEST = /\.(?:test|spec)\.[cm]?[jt]sx?$/;

/** Every source file under `root` (app-relative, `/`-separated), tests and skipped folders left out. */
export function sourceFiles(appDir, { root = 'src', skip = [] }) {
  const out = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir).sort()) {
      const path = join(dir, name);
      const rel = relative(appDir, path).split(sep).join('/');
      if (skip.some((prefix) => rel === prefix || rel.startsWith(prefix.endsWith('/') ? prefix : `${prefix}/`))) continue;
      if (statSync(path).isDirectory()) walk(path);
      else if (SOURCE.test(name) && !TEST.test(name) && !name.endsWith('.d.ts')) out.push(rel);
    }
  };
  walk(join(appDir, root));
  return out;
}

/** The side a file is on: `customer`, `staff`, or `both` (a file of neither). */
export function sideOf(file, sides) {
  const under = (prefixes) => (prefixes ?? []).some((prefix) => file === prefix || file.startsWith(prefix));
  const customer = under(sides.customer);
  const staff = under(sides.staff);
  if (customer && !staff) return 'customer';
  if (staff && !customer) return 'staff';
  return 'both';
}

/** The starts of keys a text builds at run time: `` `a.b.${ `` and `"a.b." +`. */
export function keyStarts(text) {
  const out = new Set();
  for (const match of text.matchAll(/`([A-Za-z][A-Za-z0-9_-]*(?:\.[A-Za-z0-9_-]+)*\.)\$\{/g)) out.add(match[1]);
  for (const match of text.matchAll(/["']([A-Za-z][A-Za-z0-9_-]*(?:\.[A-Za-z0-9_-]+)*\.)["']\s*\+/g)) out.add(match[1]);
  return out;
}

/**
 * Each key's part, from the files that name it. `keys` is every screen key;
 * `files` is `[{ path, text }]`. Returns `{ part: { key → part }, named: { key → sides } }`.
 */
export function partsOf(keys, files, sides) {
  const named = Object.fromEntries(keys.map((key) => [key, new Set()]));
  const byStart = new Map();
  for (const { path, text } of files) {
    const side = sideOf(path, sides);
    for (const start of keyStarts(text)) {
      const held = byStart.get(start) ?? byStart.set(start, new Set()).get(start);
      held.add(side);
    }
    for (const match of text.matchAll(/(["'`])([A-Za-z][A-Za-z0-9_-]*(?:\.[A-Za-z0-9_-]+)+)\1/g)) named[match[2]]?.add(side);
  }
  for (const [start, onSides] of byStart) {
    for (const key of keys) if (key.startsWith(start)) for (const side of onSides) named[key].add(side);
  }
  const part = {};
  for (const key of keys) {
    const on = named[key];
    part[key] = on.size === 1 && on.has('customer') ? 'customer' : on.size === 1 && on.has('staff') ? 'staff' : 'shared';
  }
  return { part, named };
}

/** Reads the app's source files and files every key (see the module's note). */
export function partsFromSource(appDir, keys, { scan, sides }) {
  const files = sourceFiles(appDir, scan).map((path) => ({ path, text: readFileSync(join(appDir, path), 'utf8') }));
  return partsOf(keys, files, sides);
}
