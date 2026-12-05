/*
 * VENDORED VERBATIM from packages/manifest/src/person-import.ts.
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
 * `personImport` — ONE FILE BUILDS EACH PERSON'S ROWS.
 *
 * The block says which table a line of the file is a person of, which columns
 * tell one person from another, and which rows hang off that person:
 *
 * ```json
 * "personImport": {
 *   "root": "employees",
 *   "keys": ["staff_ref", "work_email"],
 *   "self": { "column": "manager_id", "header": "manager" },
 *   "parts": [
 *     { "table": "employment", "via": "employee_id" },
 *     { "table": "employee_private", "via": "employee_id" },
 *     { "table": "employment_terms", "via": "employee_id", "firstFrom": "valid_from" }
 *   ],
 *   "find": [
 *     { "column": "location_id", "table": "locations", "by": "name" },
 *     { "in": "employment_terms", "column": "pattern_id", "table": "work_patterns", "by": "name" }
 *   ],
 *   "findOrCreate": [
 *     { "column": "position_id", "table": "positions", "by": "name",
 *       "within": { "column": "department_id", "table": "departments", "by": "name" } }
 *   ]
 * }
 * ```
 *
 * A manager's cell holds one of the `keys`, never a name: two people can share
 * a name, and a name that picks the wrong manager gives away someone's leave.
 * A part is one row per person: either its link is unique, or it is a dated
 * series (`firstFrom`) the import starts with that person's first row, dated
 * by the file or else by their first day, never by the day of the import.
 *
 * Which account a row is stays out of reach, and so do the tables of leave:
 * what a person has taken is never brought in from a file.
 */
import { z } from 'zod';

import { LEAVE_KEPT_KEYS, type LeaveTableKey } from './leave-shape.ts';
import { refSchema, type ColumnShape, type ReferenceIssue } from './refs.ts';

const lookupSchema = z.object({ column: refSchema, table: refSchema, by: refSchema }).strict();

const placedLookup = lookupSchema.extend({
  /** The table holding `column`: the root, or one of the parts. Absent, the root. */
  in: refSchema.optional(),
});

export const personImportSchema = z
  .object({
    /** The table with one row per person: the one `staffAccounts` names. */
    root: refSchema,
    /** The unique columns that tell people apart. A manager's cell holds one of them. */
    keys: z.array(refSchema).min(1).max(4),
    /** The root's link to another person, and the header of the file's column that fills it. */
    self: z.object({ column: refSchema, header: z.string().trim().min(1).max(120) }).strict(),
    /** The tables holding one row per person. */
    parts: z
      .array(
        z
          .object({
            table: refSchema,
            via: refSchema,
            /** A dated series: the date column that, with `via`, is unique. The import writes the first row. */
            firstFrom: refSchema.optional(),
          })
          .strict(),
      )
      .max(8)
      .optional(),
    /** A cell naming a row that must already be there. */
    find: z.array(placedLookup).max(8).optional(),
    /** A cell naming a row that is made if it is not there. */
    findOrCreate: z
      .array(
        placedLookup.extend({
          /** The row a new one hangs from, found or made first. A row already there keeps its own. */
          within: lookupSchema.optional(),
        }),
      )
      .max(8)
      .optional(),
  })
  .strict();
export type PersonImport = z.infer<typeof personImportSchema>;

interface ImportColumn extends ColumnShape {
  unique?: true | undefined;
  default?: unknown;
  rules?: object | undefined;
}

interface ImportTable {
  ref: string;
  columns: readonly ImportColumn[];
  belongs?: readonly unknown[] | undefined;
  unique?: readonly (readonly string[])[] | undefined;
  leave?: { tables: Readonly<Record<LeaveTableKey, string>> } | undefined;
}

function identityColumns(table: ImportTable): Set<string> {
  const out = new Set<string>();
  for (const way of table.belongs ?? []) {
    if (typeof way !== 'object' || way === null) continue;
    const { column, identity } = way as { column?: unknown; identity?: unknown };
    if (identity === true && typeof column === 'string') out.add(column);
  }
  return out;
}

/** The tables of leave a file may never write: each request table and what only Adminium keeps. A table the rules merely read is not one. */
function leaveTables(tables: readonly ImportTable[]): Set<string> {
  const out = new Set<string>();
  for (const table of tables) {
    if (table.leave === undefined) continue;
    out.add(table.ref);
    for (const key of LEAVE_KEPT_KEYS) out.add(table.leave.tables[key]);
  }
  return out;
}

const isUnique = (column: ImportColumn): boolean => column.unique === true || column.role === 'pk';

/** A column a new row cannot be made without, and nothing fills. */
const mustBeGiven = (column: ImportColumn): boolean =>
  column.nullable !== true && column.default === undefined && column.role !== 'pk' && column.rules === undefined;

/** Everything wrong with the block, as the manifest can see it. */
export function personImportIssues(m: {
  personImport?: PersonImport | undefined;
  staffAccounts?: { table: string; identity: string; start?: unknown } | undefined;
  requiredSchema?: { tables: readonly ImportTable[] } | undefined;
}): ReferenceIssue[] {
  const block = m.personImport;
  if (block === undefined) return [];
  const out: ReferenceIssue[] = [];
  const at = (...rest: (string | number)[]) => ['personImport', ...rest];
  const all = m.requiredSchema?.tables ?? [];
  const tables = new Map(all.map((table) => [table.ref, table]));
  const leave = leaveTables(all);
  const columnOf = (table: string, column: string) => tables.get(table)?.columns.find((c) => c.ref === column);
  const isIdentity = (table: string, column: string) => {
    const held = tables.get(table);
    return held !== undefined && identityColumns(held).has(column);
  };

  /** The table exists, and is not one of leave's. */
  const usable = (ref: string, path: (string | number)[]): boolean => {
    if (!tables.has(ref)) {
      out.push({ path, message: `there is no table "${ref}"` });
      return false;
    }
    if (leave.has(ref)) {
      out.push({ path, message: `"${ref}" is a table of leave, and leave is never brought in from a file` });
      return false;
    }
    return true;
  };

  if (m.staffAccounts === undefined) out.push({ path: at(), message: '"personImport" needs the app\'s "staffAccounts" block' });
  else if (m.staffAccounts.table !== block.root) out.push({ path: at('root'), message: `"root" must be "${m.staffAccounts.table}", the table "staffAccounts" names` });

  const rootOk = usable(block.root, at('root'));

  const seenKeys = new Set<string>();
  block.keys.forEach((key, k) => {
    if (seenKeys.has(key)) out.push({ path: at('keys', k), message: `"${key}" is named twice` });
    seenKeys.add(key);
    if (!rootOk) return;
    const column = columnOf(block.root, key);
    if (column === undefined) out.push({ path: at('keys', k), message: `"${block.root}" has no column "${key}"` });
    else if (isIdentity(block.root, key)) out.push({ path: at('keys', k), message: `"${block.root}.${key}" says which account a row is, and a file never names that` });
    else if (!isUnique(column)) out.push({ path: at('keys', k), message: `"${block.root}.${key}" must be unique: a key that two people share tells nobody apart` });
    else if (column.type !== 'text') out.push({ path: at('keys', k), message: `"${block.root}.${key}" must be a text column` });
  });

  if (rootOk) {
    const self = columnOf(block.root, block.self.column);
    if (self === undefined) out.push({ path: at('self', 'column'), message: `"${block.root}" has no column "${block.self.column}"` });
    else if (self.references !== block.root) out.push({ path: at('self', 'column'), message: `"${block.root}.${block.self.column}" must link to "${block.root}"` });
    else if (self.nullable !== true) out.push({ path: at('self', 'column'), message: `"${block.root}.${block.self.column}" must be nullable: a person is written first and given a manager after` });
  }

  const partRefs = new Set<string>();
  (block.parts ?? []).forEach((part, p) => {
    const here = (...rest: (string | number)[]) => at('parts', p, ...rest);
    if (partRefs.has(part.table)) out.push({ path: here('table'), message: `"${part.table}" is named twice` });
    partRefs.add(part.table);
    if (part.table === block.root) {
      out.push({ path: here('table'), message: 'a part is another table than the root' });
      return;
    }
    if (!usable(part.table, here('table'))) return;
    const held = tables.get(part.table)!;
    const via = columnOf(part.table, part.via);
    if (via === undefined) {
      out.push({ path: here('via'), message: `"${part.table}" has no column "${part.via}"` });
      return;
    }
    if (isIdentity(part.table, part.via)) out.push({ path: here('via'), message: `"${part.table}.${part.via}" says which account a row is, and a file never names that` });
    if (via.references !== block.root) out.push({ path: here('via'), message: `"${part.table}.${part.via}" must link to "${block.root}"` });
    if (part.firstFrom === undefined) {
      if (via.unique !== true) out.push({ path: here('via'), message: `"${part.table}.${part.via}" must be unique: a part is one row per person (a dated series says "firstFrom")` });
      return;
    }
    if (m.staffAccounts !== undefined && m.staffAccounts.start === undefined) {
      out.push({ path: here('firstFrom'), message: '"firstFrom" needs "staffAccounts.start": a line with no date starts on the person\'s first day, never today' });
    }
    const from = columnOf(part.table, part.firstFrom);
    if (from === undefined) out.push({ path: here('firstFrom'), message: `"${part.table}" has no column "${part.firstFrom}"` });
    else if (from.type !== 'date') out.push({ path: here('firstFrom'), message: `"${part.table}.${part.firstFrom}" must be a date column` });
    const pair = new Set([part.via, part.firstFrom]);
    if (!(held.unique ?? []).some((set) => set.length === 2 && set.every((name) => pair.has(name)))) {
      out.push({ path: here('firstFrom'), message: `"${part.table}" must declare "${part.via}" and "${part.firstFrom}" unique together: a part is one row per person per date` });
    }
  });

  const placed = new Set<string>();

  /** The table a cell names a row of, with a unique text column to find that row by: a name that fits two rows never picks one. */
  const lookupOk = (lookup: { table: string; by: string }, path: (string | number)[]): void => {
    if (!usable(lookup.table, [...path, 'table'])) return;
    if (lookup.table === block.root || partRefs.has(lookup.table)) out.push({ path: [...path, 'table'], message: `"${lookup.table}" is written by this import, so a cell cannot look a row up in it` });
    const by = columnOf(lookup.table, lookup.by);
    if (by === undefined) out.push({ path: [...path, 'by'], message: `"${lookup.table}" has no column "${lookup.by}"` });
    else if (by.type !== 'text' || by.unique !== true) out.push({ path: [...path, 'by'], message: `"${lookup.table}.${lookup.by}" must be a unique text column: a cell has to name one row` });
  };

  /** The column a lookup fills: on the root or a part, linking to the lookup's table, and named once. */
  const placeOk = (lookup: { in?: string | undefined; column: string; table: string }, path: (string | number)[]): void => {
    const home = lookup.in ?? block.root;
    if (home !== block.root && !partRefs.has(home)) {
      out.push({ path: [...path, 'in'], message: `"${home}" is neither the root nor a part` });
      return;
    }
    const name = `${home}.${lookup.column}`;
    if (placed.has(name)) out.push({ path: [...path, 'column'], message: `"${name}" is named twice` });
    placed.add(name);
    const column = columnOf(home, lookup.column);
    if (column === undefined) out.push({ path: [...path, 'column'], message: `"${home}" has no column "${lookup.column}"` });
    else if (isIdentity(home, lookup.column)) out.push({ path: [...path, 'column'], message: `"${name}" says which account a row is, and a file never names that` });
    else if (column.references !== lookup.table) out.push({ path: [...path, 'column'], message: `"${name}" must link to "${lookup.table}"` });
    if (home === block.root && lookup.column === block.self.column) out.push({ path: [...path, 'column'], message: `"${name}" is the manager's column, which holds a key` });
  };

  (block.find ?? []).forEach((lookup, f) => {
    const path = at('find', f);
    placeOk(lookup, path);
    lookupOk(lookup, path);
  });

  (block.findOrCreate ?? []).forEach((lookup, f) => {
    const path = at('findOrCreate', f);
    placeOk(lookup, path);
    lookupOk(lookup, path);
    const target = tables.get(lookup.table);
    if (target === undefined) return;
    if (lookup.within !== undefined) {
      const within = lookup.within;
      const link = columnOf(lookup.table, within.column);
      if (link === undefined) out.push({ path: [...path, 'within', 'column'], message: `"${lookup.table}" has no column "${within.column}"` });
      else if (link.references !== within.table) out.push({ path: [...path, 'within', 'column'], message: `"${lookup.table}.${within.column}" must link to "${within.table}"` });
      lookupOk(within, [...path, 'within']);
      const parent = tables.get(within.table);
      for (const column of parent?.columns ?? []) {
        if (column.ref !== within.by && mustBeGiven(column)) out.push({ path: [...path, 'within', 'table'], message: `a new "${within.table}" row needs "${column.ref}", which a name cannot give` });
      }
    }
    for (const column of target.columns) {
      if (column.ref !== lookup.by && column.ref !== lookup.within?.column && mustBeGiven(column)) {
        out.push({ path: [...path, 'table'], message: `a new "${lookup.table}" row needs "${column.ref}", which a name cannot give` });
      }
    }
  });

  return out;
}
