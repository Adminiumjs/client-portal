/**
 * THIS APP'S `translations/` FOLDER, READ AS ADMINIUM READS IT.
 *
 * The app keeps every word it shows in `translations/` (`adminium-translations/1`:
 * `index.json`, then `<part>/<tag>.json`). A server takes a package's words only
 * when its reader finds no error in the folder, and `adminium words check` is
 * that reader run by hand; this runs it on every test run, so a word that would
 * be refused at install is refused here first. A warning is not let in either:
 * each one is a word that shows wrong.
 *
 * The reader is the server's own (`apps/server/src/translations/folder.ts`),
 * which is on no registry, so `../testing/translations-folder.ts` is a copy of
 * it, byte for byte; its one import from outside, the editor's ICU check, is
 * the published `@adminiumjs/i18n` under the name the server imports it by. The
 * last block holds the copy to the server's file when an engine checkout sits
 * beside this repo (`ADMINIUM_ENGINE`, or `../adminium`), and skips otherwise.
 *
 * The folder is also what `scripts/words/convert.mjs` writes: each screen key in
 * its part (the chrome `shared`, the clients' pages and the enquiry form
 * `customer`, the desk `staff`), and a second run changes nothing.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

// @ts-expect-error — a build script, plain JavaScript with no types of its own.
import { drift, plan } from "../../scripts/words/convert.mjs";
// @ts-expect-error — as above.
import config from "../../scripts/words/config.mjs";
import { readTranslationsFolder, TRANSLATIONS_DIR, type FolderProblem, type ReadFolderResult } from "../testing/translations-folder.ts";

const ROOT = resolve(fileURLToPath(new URL("../..", import.meta.url)));

const diskReader =
  (folder: string) =>
  async (path: string): Promise<Buffer | null> => {
    const file = join(folder, ...path.split("/"));
    return existsSync(file) && statSync(file).isFile() ? readFileSync(file) : null;
  };

/** Files under `translations/` the index names no part and language for (the review ledger, `status/`, aside): the CLI's rule. */
function strayFiles(folder: string, result: ReadFolderResult): FolderProblem[] {
  if (result.folder === null) return [];
  const known = new Set(["index.json"]);
  for (const part of result.folder.index.parts) for (const tag of result.folder.index.languages) known.add(`${part}/${tag}.json`);
  const out: FolderProblem[] = [];
  const walk = (dir: string, prefix: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = prefix === "" ? entry.name : `${prefix}/${entry.name}`;
      if (entry.isDirectory()) {
        if (path !== "status") walk(join(dir, entry.name), path);
      } else if (!known.has(path)) out.push({ level: "warning", path: `${TRANSLATIONS_DIR}/${path}`, message: "index.json names no part and language this file is for, so nothing reads it." });
    }
  };
  walk(join(folder, TRANSLATIONS_DIR), "");
  return out;
}

const said = (problems: readonly FolderProblem[]): string[] => problems.map((problem) => `${problem.level} ${problem.path}${problem.key === undefined ? "" : ` "${problem.key}"`}: ${problem.message}`);

describe("translations/", () => {
  it("is a folder the server takes: no error, no warning, no file nothing reads", async () => {
    const result = await readTranslationsFolder(diskReader(ROOT));
    const problems = [...result.problems, ...strayFiles(ROOT, result)];
    expect(result.folder, said(problems).join("\n")).not.toBeNull();
    expect(said(problems)).toEqual([]);
  });

  it("has every part, in the eight languages, none of them partial, with `|` plural forms", async () => {
    const { folder } = await readTranslationsFolder(diskReader(ROOT));
    expect(folder?.index.parts).toEqual(["staff", "customer", "shared", "manifest"]);
    expect(folder?.index.languages).toEqual(["en-US", "de-DE", "fr-FR", "da-DK", "cs-CZ", "ar-EG", "zh-CN", "zh-TW"]);
    expect(folder?.index.partial).toEqual([]);
    expect(folder?.index.plural).toBe("pipe");
  });

  it("locks the sentence a client ticks to accept and sign, which the signature and its fingerprint are kept with", async () => {
    const { folder } = await readTranslationsFolder(diskReader(ROOT));
    expect(folder?.index.locked).toEqual(["client.proposal.agree", "client.proposal.agreeNoTerms"]);
    // In the clients' part, so it is what their page shows.
    for (const key of folder?.index.locked ?? []) expect(folder?.words.get("customer")?.get("en-US")?.has(key), key).toBe(true);
    expect((config as { locked: string[] }).locked).toEqual(folder?.index.locked);
  });

  it("is what `node scripts/words/convert.mjs` writes: each key in its part, and a second run changes nothing", async () => {
    const { files } = (await plan(ROOT, config)) as { files: Record<string, string> };
    expect(drift(ROOT, files), "run `node scripts/words/convert.mjs`").toEqual([]);
  });
});

/** Where the engine's source is, if it is beside this repo. */
function engineReader(): string | null {
  const roots = [process.env["ADMINIUM_ENGINE"], join(ROOT, "..", "adminium")].filter((root): root is string => root !== undefined && root !== "");
  for (const root of roots) {
    const file = join(root, "apps/server/src/translations/folder.ts");
    if (existsSync(file)) return file;
  }
  return null;
}

describe("the reader is the server's own", () => {
  const engine = engineReader();

  it.skipIf(engine === null)("byte for byte (an engine checkout beside this repo, or ADMINIUM_ENGINE)", () => {
    expect(readFileSync(new URL("../testing/translations-folder.ts", import.meta.url), "utf8")).toBe(readFileSync(engine as string, "utf8"));
  });
});
