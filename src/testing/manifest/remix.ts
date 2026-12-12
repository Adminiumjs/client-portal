/*
 * VENDORED VERBATIM from packages/manifest/src/remix.ts.
 * Never hand-edit this copy: change the monorepo package and re-run
 * `node scripts/sync-manifest-validator.mjs`.
 *
 * WHY A COPY. `@adminium/manifest` is not published to npm and this app is a
 * standalone repo that must build from a clean clone, so it cannot depend on
 * the monorepo. It lives under `testing/` because `zod` is a devDependency
 * here and a runtime dependency the host does not carry — nothing in
 * the shipped bundle's import graph may reach it, which sources.test.ts gates.
 *
 * The only edits are import specifiers: `.js` becomes `.ts`, and the
 * `@adminium/add-on-contracts` package import becomes relative ones.
 */
/**
 * WHERE A REMIX CAME FROM: `remix: {from: {key, version, name, author}}`.
 *
 * A remix is a copy of a site template, made a person's own app under a key
 * of its own. It never takes an update (Studio does not look one up for an
 * app that carries this field), and it keeps one credit line, "Remixed from
 * <template> by <author>", because the template's licence asks that its
 * notice travel with every copy. So the credit lives in the app's files,
 * where it goes wherever the app is packed or copied.
 *
 * It is not `provenance`: that names a file saved from a database, and
 * changes how the app installs. A remix is an ordinary app.
 *
 * `reviewed` is true only for a template the catalog listed (Adminium
 * reviewed it); a remix of a file says "not reviewed by Adminium".
 *
 * The words are plain: no address, no mark that hides or turns text, nothing
 * a page would read as markup. Strict: nothing else rides along.
 */
import { z } from 'zod';

/** A template's key, as the templates catalog lists one. */
const KEY = /^[a-z][a-z0-9-]{1,79}$/;
const VERSION = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

/** Whether a credit's words read as plain words: no address, no markup, no control or direction marks. */
export function plainCreditWords(value: string): boolean {
  if (value.trim() !== value || value === '') return false;
  // Controls, zero-width and direction marks: what hides or reorders what a person reads.
  // eslint-disable-next-line no-control-regex -- control characters are what this refuses.
  if (/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/u.test(value)) return false;
  if (/[<>`]/.test(value)) return false;
  // An address of any kind: a scheme, a web name, an e-mail address.
  if (/[a-z][a-z0-9+.-]*:\/\//i.test(value) || /\bwww\./i.test(value) || /\S@\S/.test(value)) return false;
  return true;
}

const words = (most: number) => z.string().min(1).max(most).refine(plainCreditWords, { message: 'plain words: no address, no markup, no hidden marks' });

export const remixSchema = z
  .object({
    from: z
      .object({
        key: z.string().regex(KEY, 'a template key'),
        version: z.string().regex(VERSION, 'a version'),
        /** The template's name, as the catalog (or the file) gave it. */
        name: words(80),
        /** Who published it. */
        author: words(80),
        /** Adminium reviewed it: the catalog listed it. Absent or false for a template from a file. */
        reviewed: z.boolean().optional(),
      })
      .strict(),
  })
  .strict();
export type Remix = z.infer<typeof remixSchema>;
