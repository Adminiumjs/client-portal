/*
 * VENDORED VERBATIM from packages/manifest/src/retired.ts.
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
 * A COLUMN AN APP NO LONGER DECLARES, KEPT IN THE DATABASE (`retired`).
 *
 * An update is additive: a column a new version leaves out stays in the
 * table, holding what it held, and keeps requiring a value where it did. A
 * closed list of values that becomes a table of its own (a product's six
 * crafts, now the shop's own categories) leaves the old column behind, still
 * NOT NULL, while the new link starts empty on every row. A table says so:
 *
 *     retired: [{
 *       column: 'category',
 *       link: {
 *         to: 'category_id',          // a nullable link of this table
 *         by: 'slug',                 // the linked table's key or unique column
 *         rows: [{ slug: 'coasters', name: { '@t': { 'en-US': 'Coasters' } }, position: 1 }, …],
 *       },
 *     }]
 *
 * On the update that brings it, Adminium makes the old column optional (the
 * app no longer fills it), writes `rows` into the linked table when that
 * table is still empty (texts in the updating person's language, as seeds
 * are), and links each row whose old value names a row by `by`. A value
 * that names none is left unlinked. A fresh install never runs it: what a
 * new install starts with is the app's `seeds`.
 *
 * Only an app's table says it: an add-on's update does not run the step.
 *
 * Pure.
 */
import { z } from 'zod';

import { bcp47TagSchema, refSchema, scalarSchema } from './refs.ts';

/** The most columns one table retires, and the most rows one link writes. */
export const RETIRED_MAX = 8;
export const RETIRED_ROWS_MAX = 200;

/** A value of a row the step writes: a plain value, or a text in several languages (`{"@t": {…}}`), picked as seeds pick one. */
const retiredValueSchema = z.union([
  scalarSchema,
  z.null(),
  z
    .object({ '@t': z.record(bcp47TagSchema, z.string().min(1).max(1000)).refine((texts) => texts['en-US'] !== undefined, { message: 'a text in several languages includes en-US' }) })
    .strict(),
]);

export const retiredLinkSchema = z
  .object({
    /** A nullable link (`fk`) of this table, filled for the rows already there. */
    to: refSchema,
    /** The column of the linked table an old value is compared with: its key, or a unique column. */
    by: refSchema,
    /** Rows written into the linked table while it is empty. */
    rows: z.array(z.record(z.string(), retiredValueSchema)).min(1).max(RETIRED_ROWS_MAX).optional(),
  })
  .strict();

export const retiredColumnSchema = z
  .object({
    /** The column as the table keeps it: no longer one of the table's `columns`. */
    column: refSchema,
    link: retiredLinkSchema.optional(),
  })
  .strict();
export type RetiredColumn = z.infer<typeof retiredColumnSchema>;

export const retiredSchema = z.array(retiredColumnSchema).min(1).max(RETIRED_MAX);
export type Retired = z.infer<typeof retiredSchema>;

interface RetiredTableShape {
  ref: string;
  builtOn?: string | undefined;
  private?: boolean | undefined;
  retired?: Retired | undefined;
  columns: readonly { ref: string; type: string; role?: string | undefined; references?: string | undefined; nullable?: boolean | undefined; unique?: boolean | undefined }[];
}

/**
 * Everything wrong with the tables' `retired`, across the manifest: a column
 * still declared, retired twice, a link that is not a nullable link of the
 * table, a `by` that does not find one row, a row that names a column the
 * linked table lacks or carries no `by` value, two rows with the same one,
 * and a linked table seeds may not fill either. On an add-on, any `retired`.
 */
export function retiredIssues(m: { kind: string; requiredSchema?: { tables: readonly RetiredTableShape[] } | undefined }): { path: (string | number)[]; message: string }[] {
  const out: { path: (string | number)[]; message: string }[] = [];
  const tables = m.requiredSchema?.tables ?? [];
  const byRef = new Map(tables.map((table) => [table.ref, table]));
  tables.forEach((table, t) => {
    if (table.retired === undefined) return;
    const here = (...path: (string | number)[]) => ['requiredSchema', 'tables', t, 'retired', ...path];
    if (m.kind !== 'app') {
      out.push({ path: here(), message: "only an app's table retires a column: an add-on's update does not run that step" });
      return;
    }
    const seen = new Set<string>();
    const targets = new Set<string>();
    table.retired.forEach((entry, r) => {
      if (table.columns.some((column) => column.ref === entry.column)) {
        out.push({ path: here(r, 'column'), message: `"${entry.column}" is still one of the table's columns: a retired column is one the app no longer declares` });
      }
      if (seen.has(entry.column)) out.push({ path: here(r, 'column'), message: `"${entry.column}" is retired twice` });
      seen.add(entry.column);
      const link = entry.link;
      if (link === undefined) return;
      if (targets.has(link.to)) out.push({ path: here(r, 'link', 'to'), message: `"${link.to}" is filled from two retired columns` });
      targets.add(link.to);
      const to = table.columns.find((column) => column.ref === link.to);
      if (to === undefined || to.type !== 'fk' || to.references === undefined) {
        out.push({ path: here(r, 'link', 'to'), message: `"${link.to}" is not a link (fk) of this table` });
        return;
      }
      if (to.nullable !== true) out.push({ path: here(r, 'link', 'to'), message: `"${link.to}" is filled for the rows already there, so it may be empty: make it nullable` });
      const linked = byRef.get(to.references);
      if (linked === undefined) return;
      const by = linked.columns.find((column) => column.ref === link.by);
      if (by === undefined) {
        out.push({ path: here(r, 'link', 'by'), message: `"${linked.ref}" has no column "${link.by}"` });
        return;
      }
      if (by.role !== 'pk' && by.unique !== true) out.push({ path: here(r, 'link', 'by'), message: `"${link.by}" must find one row of "${linked.ref}": its key, or a unique column` });
      if (link.rows === undefined) return;
      if (linked.builtOn !== undefined) out.push({ path: here(r, 'link', 'rows'), message: `"${linked.ref}" is built on an add-on's shape, which numbers its own rows: no rows are written into it` });
      if (linked.private === true) out.push({ path: here(r, 'link', 'rows'), message: `"${linked.ref}" is private: only the people its rows belong to write it` });
      const columns = new Set(linked.columns.map((column) => column.ref));
      const values = new Set<string>();
      link.rows.forEach((row, w) => {
        for (const name of Object.keys(row)) {
          if (!columns.has(name)) out.push({ path: here(r, 'link', 'rows', w, name), message: `"${linked.ref}" has no column "${name}"` });
        }
        const value = row[link.by];
        if (typeof value !== 'string' && typeof value !== 'number') {
          out.push({ path: here(r, 'link', 'rows', w), message: `each row carries its "${link.by}" as a plain text or number: it is what an old value is compared with` });
          return;
        }
        if (values.has(String(value))) out.push({ path: here(r, 'link', 'rows', w, link.by), message: `"${String(value)}" is given to two rows` });
        values.add(String(value));
      });
    });
  });
  return out;
}
