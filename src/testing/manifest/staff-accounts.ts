/*
 * VENDORED VERBATIM from packages/manifest/src/staff-accounts.ts.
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
 * `staffAccounts` — THE APP'S PEOPLE ARE ITS STAFF.
 *
 * One table of the app holds a row per person, and one of its columns says
 * which account that person signs in with. The block names them, so an app's
 * HR can invite and stop its ordinary staff without being able to hand out any
 * other role:
 *
 * ```json
 * "staffAccounts": {
 *   "table": "employees",
 *   "identity": "user_id",
 *   "address": "work_email",
 *   "start": { "table": "employment", "via": "employee_id", "column": "start_date" },
 *   "zone": { "via": "location_id", "table": "locations", "column": "time_zone" }
 * }
 * ```
 *
 * Two words on a role go with it. `invitedByApp` says the role is the one the
 * door gives: `before-start` until the person's first day, `from-start` after
 * it. The door takes no role from its caller. `followsFrom` says the role is
 * held by whoever a staff column of a table names, and by nobody else:
 *
 * ```json
 * { "key": "manager", "screensOnly": true,
 *   "followsFrom": { "table": "employees", "column": "manager_user_id", "while": { "column": "listed", "in": [true] } } }
 * ```
 *
 * Both open screens and nothing else, because a role somebody else can hand
 * out, or one that follows the data, must never carry more than that.
 */
import { z } from 'zod';

import { refSchema, type ColumnShape, type ReferenceIssue } from './refs.ts';
import { listingWhileSchema, type ListingWhile } from './roles.ts';

/** When the door gives the role: before the person's first day, or from it. */
export const INVITED_BY_APP = ['before-start', 'from-start'] as const;
export const invitedByAppSchema = z.enum(INVITED_BY_APP);
export type InvitedByApp = z.infer<typeof invitedByAppSchema>;

export const followsFromSchema = z
  .object({
    table: refSchema,
    /** A staff column: whoever it names holds the role. */
    column: refSchema,
    /** Only the rows where another column of that table holds some values count. */
    while: listingWhileSchema.optional(),
  })
  .strict();
export type FollowsFrom = z.infer<typeof followsFromSchema>;

export const staffAccountsSchema = z
  .object({
    /** The table with one row per person. */
    table: refSchema,
    /** Its staff column marked `identity`: the account this row is. */
    identity: refSchema,
    /** A text column holding the address an invitation goes to. */
    address: refSchema.optional(),
    /** Where the person's first day is kept: `column` of `table`, whose `via` links to the person. */
    start: z.object({ table: refSchema, via: refSchema, column: refSchema }).strict().optional(),
    /** Where the person's time zone is kept: `column` of `table`, which the person's `via` links to. */
    zone: z.object({ via: refSchema, table: refSchema, column: refSchema }).strict().optional(),
  })
  .strict();
export type StaffAccounts = z.infer<typeof staffAccountsSchema>;

/** The one grant that opens the door. A role the door gives, or one that follows the data, never holds it. */
export const PEOPLE_MANAGE_GRANT = 'people:@:manage';

const SCREEN_GRANT = /^(?:table:@|page:@)|^app:@:staff$/;

interface StaffColumn extends ColumnShape {
  unique?: true | undefined;
  rules?: { staff?: unknown; copy?: { clearsWithLink?: true | undefined } | undefined } | undefined;
}

interface StaffTable {
  ref: string;
  columns: readonly StaffColumn[];
  belongs?: readonly unknown[] | undefined;
}

interface StaffRole {
  key: string;
  cloneFrom?: string | undefined;
  permissions?: readonly string[] | undefined;
  screensOnly?: boolean | undefined;
  invitedByApp?: InvitedByApp | undefined;
  followsFrom?: FollowsFrom | undefined;
}

function identityWay(table: StaffTable, column: string): boolean {
  return (table.belongs ?? []).some((way) => typeof way === 'object' && way !== null && (way as { column?: unknown }).column === column && (way as { identity?: unknown }).identity === true);
}

function whileColumn(guard: ListingWhile): string {
  return guard.column;
}

/** Everything wrong with the block and the two role words, as the manifest can see it. */
export function staffAccountsIssues(m: { staffAccounts?: StaffAccounts | undefined; roles?: readonly StaffRole[] | undefined; requiredSchema: { tables: readonly StaffTable[] } }): ReferenceIssue[] {
  const out: ReferenceIssue[] = [];
  const tables = new Map(m.requiredSchema.tables.map((table) => [table.ref, table]));
  const columnOf = (table: string, column: string): StaffColumn | undefined => tables.get(table)?.columns.find((c) => c.ref === column);
  const block = m.staffAccounts;
  const roles = m.roles ?? [];

  if (block !== undefined) {
    const at = (...rest: (string | number)[]) => ['staffAccounts', ...rest];
    const person = tables.get(block.table);
    if (person === undefined) out.push({ path: at('table'), message: `there is no table "${block.table}"` });
    else {
      const identity = columnOf(block.table, block.identity);
      if (identity === undefined) out.push({ path: at('identity'), message: `"${block.table}" has no column "${block.identity}"` });
      else {
        if (identity.rules?.staff === undefined) out.push({ path: at('identity'), message: `"${block.table}.${block.identity}" is not a staff column` });
        if (!identityWay(person, block.identity)) out.push({ path: at('identity'), message: `"${block.table}" must say this column is who the row is about: "belongs": [{ "column": "${block.identity}", "identity": true }]` });
        if (identity.unique !== true) out.push({ path: at('identity'), message: `"${block.table}.${block.identity}" must be unique: one account is one person` });
        if (identity.nullable !== true) out.push({ path: at('identity'), message: `"${block.table}.${block.identity}" must be nullable: a person has no account until they are invited` });
      }
      if (block.address !== undefined) {
        const address = columnOf(block.table, block.address);
        if (address === undefined) out.push({ path: at('address'), message: `"${block.table}" has no column "${block.address}"` });
        else if (address.type !== 'text') out.push({ path: at('address'), message: `"${block.table}.${block.address}" must be a text column` });
      }
      if (block.zone !== undefined) {
        const via = columnOf(block.table, block.zone.via);
        if (via === undefined) out.push({ path: at('zone', 'via'), message: `"${block.table}" has no column "${block.zone.via}"` });
        else if (via.references !== block.zone.table) out.push({ path: at('zone', 'via'), message: `"${block.table}.${block.zone.via}" must link to "${block.zone.table}"` });
        const zone = columnOf(block.zone.table, block.zone.column);
        if (zone === undefined) out.push({ path: at('zone', 'column'), message: `"${block.zone.table}" has no column "${block.zone.column}"` });
        else if (zone.type !== 'text') out.push({ path: at('zone', 'column'), message: `"${block.zone.table}.${block.zone.column}" must be a text column holding a time zone` });
      }
    }
    if (block.start !== undefined) {
      const via = columnOf(block.start.table, block.start.via);
      if (via === undefined) out.push({ path: at('start', 'via'), message: `"${block.start.table}" has no column "${block.start.via}"` });
      else if (via.references !== block.table) out.push({ path: at('start', 'via'), message: `"${block.start.table}.${block.start.via}" must link to "${block.table}"` });
      const start = columnOf(block.start.table, block.start.column);
      if (start === undefined) out.push({ path: at('start', 'column'), message: `"${block.start.table}" has no column "${block.start.column}"` });
      else if (start.type !== 'date') out.push({ path: at('start', 'column'), message: `"${block.start.table}.${block.start.column}" must be a date column` });
    }
    if (!roles.some((role) => role.invitedByApp === 'from-start')) out.push({ path: at(), message: 'one role must say "invitedByApp": "from-start": the role a person holds once they have started' });
  }

  const seen = new Map<InvitedByApp, string>();
  roles.forEach((role, r) => {
    const here = (...rest: (string | number)[]) => ['roles', r, ...rest];
    const from = role.cloneFrom === undefined ? undefined : roles.find((other) => other.key === role.cloneFrom);
    const grants = [...(from?.permissions ?? []), ...(role.permissions ?? [])];
    const given = role.invitedByApp !== undefined;
    const follows = role.followsFrom !== undefined;
    if (!given && !follows) return;
    const word = given ? 'invitedByApp' : 'followsFrom';
    if (given && follows) out.push({ path: here('followsFrom'), message: 'a role is given by the door or follows the data, never both' });
    if (block === undefined) out.push({ path: here(word), message: `"${word}" needs the app's "staffAccounts" block` });
    if (role.screensOnly !== true) out.push({ path: here(word), message: `a role with "${word}" must be screensOnly` });
    for (const grant of grants) {
      if (grant === PEOPLE_MANAGE_GRANT) out.push({ path: here('permissions'), message: `a role with "${word}" never holds "${PEOPLE_MANAGE_GRANT}": whoever holds it could invite their own kind` });
      else if (!SCREEN_GRANT.test(grant)) out.push({ path: here('permissions'), message: `a role with "${word}" opens screens only (table:@…, page:@…, app:@:staff), and "${grant}" is not one` });
    }
    if (role.invitedByApp !== undefined) {
      const other = seen.get(role.invitedByApp);
      if (other !== undefined) out.push({ path: here('invitedByApp'), message: `"${other}" already says "${role.invitedByApp}": the door has one role for each` });
      seen.set(role.invitedByApp, role.key);
    }
    if (role.followsFrom !== undefined) {
      const rule = role.followsFrom;
      const column = columnOf(rule.table, rule.column);
      if (!tables.has(rule.table)) out.push({ path: here('followsFrom', 'table'), message: `there is no table "${rule.table}"` });
      else if (column === undefined) out.push({ path: here('followsFrom', 'column'), message: `"${rule.table}" has no column "${rule.column}"` });
      else if (column.rules?.staff === undefined) out.push({ path: here('followsFrom', 'column'), message: `"${rule.table}.${rule.column}" is not a staff column` });
      else if (column.rules.copy !== undefined && column.rules.copy.clearsWithLink !== true) {
        out.push({ path: here('followsFrom', 'column'), message: `"${rule.table}.${rule.column}" is a copy that keeps its value when its link is emptied, so the role would go on following somebody who left: give the copy "clearsWithLink": true` });
      }
      if (rule.while !== undefined && tables.has(rule.table) && columnOf(rule.table, whileColumn(rule.while)) === undefined) {
        out.push({ path: here('followsFrom', 'while', 'column'), message: `"${rule.table}" has no column "${whileColumn(rule.while)}"` });
      }
    }
  });
  return out;
}
