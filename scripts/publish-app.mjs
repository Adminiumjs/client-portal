// SPDX-License-Identifier: AGPL-3.0-only
//
// publish-app.mjs — put this app's built surfaces in the downloads bucket and
// record what was released.
//
// VENDORED. The canonical copy is `workplan/tools/app-release/publish-app.mjs`
// in the Adminium monorepo; `app-release.sh sync` copies it into every app repo
// beside `r2.mjs`. Edit them there, never here.
//
// ─── Why the package is staged rather than packed from the repo root ─────────
//
// This repo's root is its SOURCE — src/, db/, node_modules, the demo seed. What
// Adminium installs is `manifest.json` plus the built `dist-surface/<key>/<side>`
// directories, which the install path expects to find at `staff/` and
// `customer/` once the archive's `package/` prefix is stripped. Staging produces
// exactly that and nothing else, so the released file cannot drift from what the
// server unpacks, and no `files` field here has to stay in step with a layout it
// does not own.
//
// An app that opts in (`"adminium": { "packSource": true }` in its
// package.json) also carries its editable source under `source/`, so an
// engine's "Make it editable here" can copy it into a project folder. See
// "The app's source" below for what goes in.
//
// ─── The ledger is the point of the second half ──────────────────────────────
//
// `RELEASES.json` records `{name, version, integrity, publishedAt}` for every
// release. The marketplace catalog carries that integrity to every server, and a
// server keeps a download only if its bytes hash to it — so a row may
// exist only for bytes the public address really serves. It is committed and
// tagged, readable at a pinned SHA, rather than left as a build artifact.
//
// Usage:
//   node scripts/publish-app.mjs --dry-run   pack + X-ray; uploads nothing, needs no credentials
//   node scripts/publish-app.mjs             upload, read back, then write RELEASES.json
//
// Both read the newest published @adminiumjs/adminium from the npm registry
// first, and refuse a manifest whose compatibility.minAdminiumVersion is newer.
//
// A real run needs R2_ACCOUNT_ID, R2_BUCKET, R2_ACCESS_KEY_ID and
// R2_SECRET_ACCESS_KEY; release.yml maps them from the Adminiumjs organization.
//
// RE-RUNNING IS THE RECOVERY. The bucket never replaces a file. A rerun that
// packs the same bytes finds them already there and finishes the read-back and
// the ledger; a rerun that packs DIFFERENT bytes stops, because that version
// number is burned — release the next patch. There is no retraction either: a
// released file stays in the bucket for good, and the next patch supersedes it.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

import { assertMinimumReleased, newestAdminium, objectKeyFor, publishObject, r2ConfigFromEnv } from './r2.mjs';

const known = new Set(['--dry-run']);
const unknown = process.argv.slice(2).filter((arg) => !known.has(arg));
if (unknown.length > 0) {
  // `--tag` and `--record` belonged to the npm pipeline. Refuse them by name
  // rather than ignore them: an ignored flag reads as one that took effect.
  throw new Error(`unknown argument(s): ${unknown.join(' ')} — the only flag is --dry-run`);
}
const dryRun = process.argv.includes('--dry-run');
const root = resolve('.');

const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
const { key, version, kind } = manifest;
if (kind !== 'app') throw new Error(`manifest.json declares kind "${String(kind)}" — this releases apps`);
if (typeof key !== 'string' || typeof version !== 'string') throw new Error('manifest.json has no key/version');
// Before any packing: a missing credential should cost nothing, and a bad key or
// version must not get as far as a bucket path.
const objectKey = objectKeyFor({ kind: 'app', key, version });
const config = dryRun ? undefined : r2ConfigFromEnv(process.env);
if (config?.test) console.log(`TEST ENDPOINTS — bucket ${config.endpoint}, read-back ${config.publicBase}`);
// A minimum no published Adminium meets would sit in the released file forever.
// Checked in a dry run too, so a rehearsal says what the release would.
const newest = await newestAdminium();
const minimum = assertMinimumReleased(manifest, newest);
console.log(`${key}@${version} needs Adminium ${minimum}; the newest published is ${newest}`);

const built = join(root, 'dist-surface', key);
const sides = ['staff', 'customer'].filter((side) => existsSync(join(built, side, 'index.html')));
if (sides.length === 0) {
  throw new Error(`no built surface under ${built} — run \`npm run build:surface\` first`);
}

// ─── The build must BE the committed source ──────────────────────────────────
//
// A released version is immutable, so the one thing this script must never do
// is pack a build that is not the code in git. It did: `app-clinic@0.1.0` went
// out from a dist-surface built on Aug 28 while 54 shipped files (+9,580 lines)
// had been committed since, because nothing here compared the two — the build
// merely had to EXIST. Two refusals close that:
//
//   DIRTY — uncommitted changes to anything that can reach the bundle mean the
//           build may contain code no commit holds.
//   STALE — a build older than the newest commit touching those paths is, by
//           construction, not that commit.
//
// The path filter is an EXCLUSION list on purpose. Leaving out a path that
// does not ship only costs a needless rebuild; leaving out one that DOES ship
// is the clinic bug again. So everything counts except what provably cannot
// reach the bundle. Under Actions both pass on their own: the checkout is
// clean and the workflow builds after it.
const NOT_SHIPPED = [
  ':!RELEASES.json', ':!.github', ':!.claude', ':!*.md', ':!scripts',
  ':!src/testing', ':!**/*.test.ts', ':!**/*.test.tsx', ':!dist-surface', ':!dist',
];
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const dirty = git('status', '--porcelain', '--', '.', ...NOT_SHIPPED);
if (dirty !== '') {
  throw new Error(
    `uncommitted changes can reach the bundle — commit them, rebuild, then release:\n${dirty
      .split('\n')
      .map((l) => `  ${l}`)
      .join('\n')}`,
  );
}
const lastCommit = Number(git('log', '-1', '--format=%ct', '--', '.', ...NOT_SHIPPED) || '0');
const oldestSide = Math.min(...sides.map((side) => statSync(join(built, side, 'index.html')).mtimeMs / 1000));
if (oldestSide < lastCommit) {
  const hours = Math.round((lastCommit - oldestSide) / 3600);
  throw new Error(
    `the build is STALE: dist-surface predates the last shipped-path commit by ~${hours}h.\n` +
      '  Run `npm run build:surface`, then release.',
  );
}

// The name is npm-shaped because `npm pack` needs one and the files copied from
// npm carry it. Nothing resolves it on a registry any more; the ledger
// and the tarball's own package.json keep it so every row reads the same way.
const name = `@adminiumjs/app-${key}`;

// `repository` records where the file was built from. Under Actions,
// GITHUB_REPOSITORY is that repo; locally it is read from `origin`.
const repoSlug = (() => {
  if (process.env.GITHUB_REPOSITORY) return process.env.GITHUB_REPOSITORY;
  const origin = git('remote', 'get-url', 'origin');
  const m = origin.match(/github\.com[/:]([^/]+\/[^/]+?)(?:\.git)?$/);
  if (m === null) throw new Error(`origin is not a GitHub repository (${origin})`);
  return m[1];
})();
// Sample data rides in the package exactly when the manifest names it (the
// install reads `seeds/<file>` from the unpacked archive): a generic rule, so
// this script stays byte-identical across the apps that ship one and those
// that do not.
const sampleFile = manifest.sampleData?.file;
if (sampleFile !== undefined && !existsSync(join(root, sampleFile))) {
  throw new Error(`manifest.json names sample data at ${sampleFile}, and there is no such file. Run \`npm run sample\`.`);
}
const seeds = sampleFile === undefined ? [] : ['seeds'];
// The app's words ride in the package exactly when it has a `translations/`
// folder (Adminium reads it by that name at the archive's root, from 0.3.99;
// an older server keeps the entries and reads none). Generic, as the sample
// is: `status/` is the repository's review ledger and stays out.
const words = existsSync(join(root, 'translations', 'index.json')) ? ['translations'] : [];

// ─── The app's source (opt-in): what "Make it editable here" copies ──────────
//
// An engine with "Make it editable here" offers it on an install whose
// package carries `source/`: it copies `source/<path>` to `apps/<key>/<path>`
// of its project folder, and the package's root `seeds/` beside it. An older
// engine ignores `source/` (it is never served). It is OPT-IN, so no other
// app's package changes until it says so in its package.json:
//
//   "adminium": { "packSource": true }
//   "adminium": { "packSource": { "also": ["vendor", "demo-emit.ts"] } }
//
// `also` adds repo-root paths the source imports beyond the defaults below.
//
// What goes in: the committed files (`git ls-files`, so nothing ignored —
// node_modules, dist*, .env, build caches — can ride along) under the
// defaults and `also`, then the SAME rules the engine's `sourceFileOf`
// (apps/server/src/project/apps/pack-source.ts) applies when it packs a
// project app and again when it copies one — keep the two in step:
//   - left out: dot-files and dot-folders, `node_modules/`, `build.json`,
//     every `<name>.config.<js|ts|…>` (so vite.config.ts), `esbuild.<js|ts|…>`,
//     shell scripts;
//   - every `package.json` rewritten without `scripts`, `bin`, `gypfile`,
//     `husky`, `lint-staged`, `simple-git-hooks`;
//   - `seeds/` is never repeated under `source/`: the package has it at its
//     root, byte for byte.
// And, here only: `dist*` and anything a test is (`*.test.*`, `*.spec.*`,
// `testing/`, `__tests__/`, `__snapshots__/`, `__mocks__/`, `e2e/`,
// `tsconfig.e2e.json`-style test configs).
const SOURCE_DEFAULTS = [
  'manifest.json', 'manifest', 'package.json', 'index.html',
  'src', 'staff', 'customer', 'public', 'skins',
];
const RUNNING_PACKAGE_FIELDS = ['scripts', 'bin', 'gypfile', 'husky', 'lint-staged', 'simple-git-hooks'];
const TEST_FOLDERS = new Set(['testing', '__tests__', '__snapshots__', '__mocks__', 'e2e']);
const SCRIPT_EXTENSION = /\.(?:[cm]?[jt]sx?)$/;

/** Why a repo path stays out of `source/`, or null when it goes in. */
function sourceLeftOut(path) {
  const segments = path.split('/');
  const name = segments[segments.length - 1];
  const folders = segments.slice(0, -1);
  // pack-source.ts: folderLeftOut, seeds, fileLeftOut
  if (folders.some((s) => s.startsWith('.') || s === 'node_modules')) return 'a hidden folder or installed packages';
  if (segments[0] === 'seeds') return 'sample data (carried at the root)';
  if (name.startsWith('.')) return 'a hidden file';
  if (name === 'build.json') return 'a build step';
  if (/^[^.]+(?:\.[^.]+)*\.config\.[cm]?[jt]sx?$/.test(name)) return 'a tool’s config';
  if (/^esbuild\./.test(name) && SCRIPT_EXTENSION.test(name)) return 'a tool’s config';
  if (/\.(?:sh|bash|zsh|bat|cmd|ps1)$/i.test(name)) return 'a shell script';
  // This script's own: built output and tests.
  if (/^dist/.test(segments[0])) return 'built output';
  if (folders.some((s) => TEST_FOLDERS.has(s))) return 'a test';
  if (/\.(?:test|spec)\.[^/]+$/.test(name)) return 'a test';
  if (/^tsconfig\.(?:e2e|test|spec|vitest)\.json$/.test(name)) return 'a test config';
  return null;
}

/** A package.json without what runs, or null when it does not read as an object. */
function strippedPackageJson(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const kept = Object.fromEntries(Object.entries(parsed).filter(([field]) => !RUNNING_PACKAGE_FIELDS.includes(field)));
  return `${JSON.stringify(kept, null, 2)}\n`;
}

const appPackage = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const packSource = appPackage.adminium?.packSource;
let sourceRoots = [];
if (packSource === true || (packSource !== null && typeof packSource === 'object' && !Array.isArray(packSource))) {
  const also = packSource === true ? [] : (packSource.also ?? []);
  if (!Array.isArray(also) || also.some((p) => typeof p !== 'string' || p === '' || p.startsWith('/') || p.split('/').some((s) => s === '..' || s === '.'))) {
    throw new Error('package.json adminium.packSource.also must be a list of plain repo-root paths');
  }
  sourceRoots = [...SOURCE_DEFAULTS, ...also.map((p) => p.replace(/\/+$/, ''))];
} else if (packSource !== undefined && packSource !== false) {
  throw new Error('package.json adminium.packSource must be true, false, or { "also": [paths] }');
}
// `tsconfig*.json` at the root is the build config a person's tsc reads; the
// engine compiles a side with its own settings, so these are for the person.
const underSourceRoot = (path) =>
  sourceRoots.some((r) => path === r || path.startsWith(`${r}/`)) || /^tsconfig[^/]*\.json$/.test(path);

/** `[{ path, bytes }]`: the files `source/` carries, sorted by path. */
const sourceFiles = [];
const sourceLeft = new Map();
if (sourceRoots.length > 0) {
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean).sort();
  for (const path of tracked) {
    if (!underSourceRoot(path)) continue;
    const full = join(root, path);
    if (!existsSync(full) || !lstatSync(full).isFile()) continue; // links and deleted files are never carried
    const why = sourceLeftOut(path);
    if (why !== null) {
      sourceLeft.set(why, (sourceLeft.get(why) ?? 0) + 1);
      continue;
    }
    let bytes = readFileSync(full);
    if (path.split('/').pop() === 'package.json') {
      const stripped = strippedPackageJson(bytes.toString('utf8'));
      if (stripped === null) {
        sourceLeft.set('a package.json that does not read', (sourceLeft.get('a package.json that does not read') ?? 0) + 1);
        continue;
      }
      bytes = Buffer.from(stripped, 'utf8');
    }
    sourceFiles.push({ path, bytes });
  }
  if (!sourceFiles.some((f) => f.path === 'manifest.json' || f.path.startsWith('manifest/'))) {
    throw new Error('adminium.packSource is on, and the source carries no manifest');
  }
}
const source = sourceFiles.length > 0 ? ['source'] : [];

// What the engine's upload takes (apps/server/src/add-ons/archive.ts): more
// is refused there, after the bytes are already in the bucket for good.
const MAX_PACKAGE_BYTES = 32 * 1024 * 1024;
const MAX_ENTRIES = 2048;

const staging = mkdtempSync(join(tmpdir(), `app-release-${key}-`));
let released;
let integrity;
try {
  writeFileSync(
    join(staging, 'package.json'),
    `${JSON.stringify(
      {
        name,
        version,
        description: manifest.description?.fallback ?? `Built surfaces for the ${key} app.`,
        license: manifest.license ?? 'AGPL-3.0-only',
        repository: { type: 'git', url: `git+https://github.com/${repoSlug}.git` },
        files: ['manifest.json', ...sides, ...seeds, ...words, ...source],
      },
      null,
      2,
    )}\n`,
  );
  cpSync(join(root, 'manifest.json'), join(staging, 'manifest.json'));
  for (const side of sides) cpSync(join(built, side), join(staging, side), { recursive: true });
  if (seeds.length > 0) cpSync(join(root, 'seeds'), join(staging, 'seeds'), { recursive: true });
  if (words.length > 0) {
    cpSync(join(root, 'translations'), join(staging, 'translations'), {
      recursive: true,
      filter: (path) => !path.startsWith(join(root, 'translations', 'status')),
    });
  }
  for (const file of sourceFiles) {
    const target = join(staging, 'source', ...file.path.split('/'));
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, file.bytes);
  }

  // X-RAY BEFORE UPLOADING ANYTHING. A released version is immutable, so a
  // defect found after the upload is in the bucket forever. `npm pack` is only
  // the local packer: `archive.ts` reads exactly its tar shape, and
  // macOS `tar` output was already refused there.
  execFileSync('npm', ['pack', '--pack-destination', staging], { cwd: staging, stdio: 'pipe' });
  const packed = readdirSync(staging).find((f) => f.endsWith('.tgz'));
  if (packed === undefined) throw new Error('npm pack produced no tarball');
  const bytes = readFileSync(join(staging, packed));
  integrity = `sha512-${createHash('sha512').update(bytes).digest('base64')}`;

  const listed = execFileSync('tar', ['-tzf', join(staging, packed)], { encoding: 'utf8' })
    .split('\n')
    .filter(Boolean);
  const allowed = new RegExp(
    `^package/(manifest\\.json|package\\.json|staff/|customer/${seeds.length > 0 ? '|seeds/' : ''}${words.length > 0 ? '|translations/' : ''}${source.length > 0 ? '|source/' : ''})`,
  );
  const stray = listed.filter((p) => !allowed.test(p));
  if (stray.length > 0) {
    throw new Error(`tarball carries files outside the surface set:\n  ${stray.join('\n  ')}`);
  }
  // The source as packed, checked again by the same rules: npm pack must have
  // dropped nothing (a file missing here would be missing from every copy) and
  // added nothing the rules leave out.
  const packedSource = listed.filter((p) => p.startsWith('package/source/')).map((p) => p.slice('package/source/'.length)).sort();
  const sourceOff = packedSource.filter((p) => sourceLeftOut(p) !== null);
  if (sourceOff.length > 0) throw new Error(`source/ carries files the rules leave out:\n  ${sourceOff.join('\n  ')}`);
  const sourceMissing = sourceFiles.map((f) => f.path).filter((p) => !packedSource.includes(p));
  if (sourceMissing.length > 0) throw new Error(`npm pack dropped source files:\n  ${sourceMissing.join('\n  ')}`);
  for (const p of packedSource.filter((p) => p.split('/').pop() === 'package.json')) {
    const fields = Object.keys(JSON.parse(readFileSync(join(staging, 'source', p), 'utf8')));
    const running = fields.filter((f) => RUNNING_PACKAGE_FIELDS.includes(f));
    if (running.length > 0) throw new Error(`source/${p} still carries ${running.join(', ')}`);
  }
  if (listed.length > MAX_ENTRIES) throw new Error(`the package holds ${listed.length} files; an upload takes at most ${MAX_ENTRIES}`);
  if (bytes.length > MAX_PACKAGE_BYTES) throw new Error(`the package is ${bytes.length} bytes; an upload takes at most ${MAX_PACKAGE_BYTES}`);

  console.log(`${name}@${version}`);
  console.log(`  sides:     ${sides.join(', ')}`);
  if (sampleFile !== undefined) console.log(`  sample:    ${sampleFile}`);
  if (words.length > 0) console.log(`  words:     translations/ (${listed.filter((p) => p.startsWith('package/translations/')).length} files)`);
  if (source.length > 0) {
    const byRoot = new Map();
    for (const f of sourceFiles) {
      const top = f.path.split('/')[0];
      const was = byRoot.get(top) ?? { files: 0, bytes: 0, folder: false };
      byRoot.set(top, { files: was.files + 1, bytes: was.bytes + f.bytes.length, folder: was.folder || f.path.includes('/') });
    }
    const total = sourceFiles.reduce((n, f) => n + f.bytes.length, 0);
    console.log(`  source:    ${sourceFiles.length} files, ${total} bytes unpacked`);
    for (const [top, n] of byRoot) console.log(`             ${top}${n.folder ? '/' : ''}  ${n.files} file${n.files === 1 ? '' : 's'}, ${n.bytes} bytes`);
    for (const [why, n] of sourceLeft) console.log(`             left out: ${n} × ${why}`);
  } else {
    console.log('  source:    none (package.json adminium.packSource is off)');
  }
  console.log(`  entries:   ${listed.length}`);
  console.log(`  bytes:     ${bytes.length}`);
  console.log(`  integrity: ${integrity}`);
  console.log(`  object:    ${objectKey}`);

  if (dryRun) {
    // NOT `process.exit(0)`: exiting here would skip the `finally` below and
    // leak the staging directory on every dry run (it did, three times, before
    // 2026-09-12). Fall through and let the block unwind normally instead.
    console.log('\n--dry-run: nothing uploaded.');
  } else {
    released = await publishObject({
      config,
      kind: 'app',
      key,
      version,
      bytes,
      log: (line) => console.log(`  ${line}`),
    });
  }
} finally {
  rmSync(staging, { recursive: true, force: true });
}

// The ledger records real releases only.
if (dryRun) process.exit(0);

// `publishedAt` is the public host's own Last-Modified for the object, not the
// local clock: on a rerun that found the file already there, it is still the
// moment the file was first written.
const lastModified = released.lastModified === null ? Number.NaN : Date.parse(released.lastModified);
const publishedAt = Number.isNaN(lastModified) ? new Date().toISOString() : new Date(lastModified).toISOString();
console.log(`\n${released.url} serves this build (written ${publishedAt})`);

const ledgerPath = join(root, 'RELEASES.json');
const ledger = existsSync(ledgerPath)
  ? JSON.parse(readFileSync(ledgerPath, 'utf8'))
  : { schemaVersion: 1, releases: [] };
ledger.releases = [
  ...ledger.releases.filter((r) => r.version !== version),
  { name, version, integrity, publishedAt },
  // NUMERIC: a plain localeCompare is lexical and files 0.1.10 before 0.1.9.
].sort((a, b) => a.version.localeCompare(b.version, undefined, { numeric: true }));
writeFileSync(ledgerPath, `${JSON.stringify(ledger, null, 2)}\n`);
console.log(`ledger updated: ${ledgerPath}`);
