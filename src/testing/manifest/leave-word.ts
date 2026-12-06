/*
 * VENDORED VERBATIM from packages/manifest/src/leave-word.ts.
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
 * `table.leave` — the word on an app's request table that makes it a leave
 * table: which of the app's tables are its people, calendar and policies, and
 * which are the kept tables only Adminium writes.
 *
 * Column names are fixed by `leave-shape.ts`, so the word stays small and an
 * app has one list to match. This file imports zod and that shape and NOTHING
 * else: the validator's sync copies `schema.ts`'s imports flat into every app,
 * so an import of `./leave/` here would break the sync in all of them. What it
 * needs of the manifest it is handed, as plain shapes.
 */
import { z } from 'zod';

import {
  LEAVE_COLUMNS,
  LEAVE_DECIDED,
  LEAVE_INITIAL,
  LEAVE_KEPT_KEYS,
  LEAVE_KIND_TYPES,
  LEAVE_MOVES,
  LEAVE_NO_PERSON,
  LEAVE_POST_KEYED,
  LEAVE_REQUEST_COLUMNS,
  LEAVE_SETUP_COLUMNS,
  LEAVE_STARTS,
  LEAVE_STATES,
  LEAVE_TABLE_KEYS,
  LEAVE_UNIQUE_SETS,
  type LeaveColumnKind,
  type LeaveKeptKey,
  type LeaveSetupKey,
  type LeaveTableKey,
} from './leave-shape.ts';

const tableRef = z.string().regex(/^[a-z][a-z0-9_]*$/, 'a table ref');

/** A real day of the calendar, written `YYYY-MM-DD`. */
function isCalendarDay(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (match === null) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export const leaveSchema = z
  .object({
    version: z.literal(1),
    /** Each of the leave tables, by the short ref the manifest declares it under. */
    tables: z.object(Object.fromEntries(LEAVE_TABLE_KEYS.map((key) => [key, tableRef])) as Record<LeaveTableKey, typeof tableRef>).strict(),
    /** The day an app's sample rows were written for: a sample person's figures are read as of this day, for ever. */
    sampleAsOf: z.string().refine(isCalendarDay, 'a day, written YYYY-MM-DD').optional(),
    /**
     * The setting that switches the absence-by-team report on: a yes-or-no
     * column of the app's settings table, read from its row. Off while it is
     * not yes, and with no setting named the report is off for good.
     */
    absenceByTeam: z.object({ table: tableRef, column: z.string().regex(/^[a-z][a-z0-9_]*$/, 'a column ref') }).strict().optional(),
  })
  .strict();
export type LeaveRule = z.infer<typeof leaveSchema>;

export interface LeaveIssue {
  path: (string | number)[];
  message: string;
}

interface ColumnLike {
  ref: string;
  type: string;
  nullable?: boolean | undefined;
  unique?: true | undefined;
  references?: string | undefined;
  rules?: Readonly<Record<string, unknown>> | undefined;
}

interface TableLike {
  ref: string;
  columns: readonly ColumnLike[];
  unique?: readonly (readonly string[])[] | undefined;
  belongs?: readonly unknown[] | undefined;
  states?: unknown;
}

/** What the word's checks read of the rest of the manifest. */
export interface LeaveContext {
  tables: readonly TableLike[];
  roles: readonly { key: string; permissions?: readonly string[] | undefined }[];
  publicAccess: readonly { table: string }[];
  automations: readonly { trigger?: unknown; graph?: unknown }[];
  /** The columns a formula reads (`formula.ts`), handed in so this file imports nothing more. */
  formulaColumns: (expr: never) => readonly string[];
}

const isDoc = (value: unknown): value is Readonly<Record<string, unknown>> => typeof value === 'object' && value !== null && !Array.isArray(value);
const sameSet = (a: readonly string[], b: readonly string[]): boolean => a.length === b.length && [...a].sort().join('\u0000') === [...b].sort().join('\u0000');

/** Every action of a rule's graph, wherever a branch keeps it. */
function actionsOf(value: unknown, out: Readonly<Record<string, unknown>>[] = []): Readonly<Record<string, unknown>>[] {
  if (Array.isArray(value)) for (const item of value) actionsOf(item, out);
  else if (isDoc(value)) {
    if (typeof value['kind'] === 'string' && value['kind'].startsWith('record.')) out.push(value);
    for (const item of Object.values(value)) actionsOf(item, out);
  }
  return out;
}

/** Everything in a `leave` word that the engine could not run, or that would let a write around it. */
export function leaveIssues(table: TableLike, rule: LeaveRule, context: LeaveContext, at: (...rest: (string | number)[]) => (string | number)[]): LeaveIssue[] {
  const out: LeaveIssue[] = [];
  const here = (...rest: (string | number)[]) => at('leave', ...rest);
  const byRef = new Map(context.tables.map((one) => [one.ref, one]));
  const refOf = (key: LeaveTableKey): string => rule.tables[key];

  const columnsHold = (of: TableLike, wanted: Readonly<Record<string, LeaveColumnKind>>, path: (string | number)[]) => {
    for (const [name, kind] of Object.entries(wanted)) {
      const column = of.columns.find((one) => one.ref === name);
      if (column === undefined) out.push({ path, message: `"${of.ref}" has no column "${name}", which the leave rules read` });
      else if (!LEAVE_KIND_TYPES[kind].includes(column.type)) out.push({ path, message: `"${of.ref}.${name}" must be ${LEAVE_KIND_TYPES[kind].join(' or ')}` });
      else if (kind === 'staff' && column.rules?.['staff'] !== true) out.push({ path, message: `"${of.ref}.${name}" holds a staff member: mark it (rules.staff)` });
    }
  };

  // The tables and their columns.
  columnsHold(table, LEAVE_REQUEST_COLUMNS, here());
  for (const key of LEAVE_TABLE_KEYS) {
    const of = byRef.get(refOf(key));
    if (of === undefined) {
      out.push({ path: here('tables', key), message: `"${refOf(key)}" is not a table of this app` });
      continue;
    }
    if (of.ref === table.ref) out.push({ path: here('tables', key), message: 'the request table is not one of the tables it names' });
    columnsHold(of, key in LEAVE_COLUMNS ? LEAVE_COLUMNS[key as LeaveKeptKey] : LEAVE_SETUP_COLUMNS[key as LeaveSetupKey], here('tables', key));
  }
  const named = LEAVE_TABLE_KEYS.map(refOf);
  named.forEach((ref, i) => {
    if (named.indexOf(ref) !== i) out.push({ path: here('tables', LEAVE_TABLE_KEYS[i]!), message: `"${ref}" is named twice` });
  });

  const clientKey = table.columns.find((column) => column.ref === 'client_key');
  if (clientKey !== undefined && clientKey.rules?.['retryKey'] !== true) out.push({ path: here(), message: `"${table.ref}.client_key" is the request's retry key: mark it (rules.retryKey)` });

  const keptRefs = new Set(LEAVE_KEPT_KEYS.map(refOf));
  const leaveRefs = new Set([table.ref, ...keptRefs]);

  for (const key of LEAVE_KEPT_KEYS) {
    const of = byRef.get(refOf(key));
    if (of === undefined) continue;
    for (const set of LEAVE_UNIQUE_SETS[key] ?? []) {
      if (!(of.unique ?? []).some((one) => sameSet(one, set))) out.push({ path: here('tables', key), message: `"${of.ref}" holds (${set.join(', ')}) unique: declare it under "unique"` });
    }
    if (LEAVE_POST_KEYED.includes(key) && of.columns.find((column) => column.ref === 'post_key')?.unique !== true) {
      out.push({ path: here('tables', key), message: `"${of.ref}.post_key" is what posts a row once: make it unique` });
    }
  }
  // What a lot has left is added up by the engine, from what days charge and what moved out of it.
  const lots = byRef.get(refOf('lots'));
  if (lots !== undefined) {
    const rollupOf = (name: string): Readonly<Record<string, unknown>> | undefined => {
      const rollup = lots.columns.find((column) => column.ref === name)?.rules?.['rollup'];
      return isDoc(rollup) ? rollup : undefined;
    };
    const used = rollupOf('used');
    const balance = isDoc(used?.['balance']) ? used['balance'] : undefined;
    if (used?.['from'] !== refOf('charges') || used['via'] !== 'lot_id' || used['sum'] !== 'units' || balance?.['column'] !== 'left' || balance['of'] !== 'amount' || !Array.isArray(balance['minus']) || balance['minus'].join() !== 'moved' || used['cap'] !== true) {
      out.push({ path: here('tables', 'lots'), message: `"${lots.ref}.used" adds up what days charge: { "rollup": { "from": "${refOf('charges')}", "via": "lot_id", "sum": "units", "balance": { "column": "left", "of": "amount", "minus": ["moved"] }, "cap": true } }` });
    }
    const moved = rollupOf('moved');
    if (moved?.['from'] !== refOf('entries') || moved['via'] !== 'lot_id' || moved['sum'] !== 'out_units') {
      out.push({ path: here('tables', 'lots'), message: `"${lots.ref}.moved" adds up what left the lot: { "rollup": { "from": "${refOf('entries')}", "via": "lot_id", "sum": "out_units" } }` });
    }
  }
  // A notice is read by whoever is told, so it never says what kind of leave it is about.
  const notices = byRef.get(refOf('notices'));
  if (notices?.columns.some((column) => column.ref === 'leave_type_id') === true) out.push({ path: here('tables', 'notices'), message: `"${notices.ref}" holds no leave type: whoever is told must not learn it` });
  // A cover always has both its days: an empty end would read as for ever.
  const covers = byRef.get(refOf('covers'));
  for (const name of ['from_day', 'to_day']) {
    if (covers?.columns.find((column) => column.ref === name)?.nullable === true) out.push({ path: here('tables', 'covers'), message: `"${covers.ref}.${name}" is never empty: a cover has both its days` });
  }

  // The states are the engine's.
  const states = table.states;
  if (!isDoc(states)) out.push({ path: at('states'), message: 'a leave table keeps the request states: declare them' });
  else {
    if (states['column'] !== 'status') out.push({ path: at('states', 'column'), message: 'a leave request keeps its state in "status"' });
    if (states['initial'] !== LEAVE_INITIAL) out.push({ path: at('states', 'initial'), message: `a leave request starts in "${LEAVE_INITIAL}"` });
    const moves = isDoc(states['moves']) ? states['moves'] : {};
    const sameMoves =
      sameSet(Object.keys(moves), [...LEAVE_STATES]) &&
      LEAVE_STATES.every((state) => {
        const listed = moves[state];
        return Array.isArray(listed) && listed.every((move) => typeof move === 'string') && sameSet(listed as string[], [...LEAVE_MOVES[state]]);
      });
    if (!sameMoves) out.push({ path: at('states', 'moves'), message: `a leave request moves exactly as the engine does: ${LEAVE_STATES.map((state) => `${state} → ${LEAVE_MOVES[state].join(', ') || 'nothing'}`).join('; ')}` });
    if (!Array.isArray(states['starts']) || !sameSet(states['starts'].map(String), [...LEAVE_STARTS])) out.push({ path: at('states', 'starts'), message: `a leave request may start in ${LEAVE_STARTS.join(', ')}, and the engine decides which` });
    if (states['actions'] !== undefined) out.push({ path: at('states', 'actions'), message: 'a leave request is decided through its own door, not a record button' });
  }

  // Nothing works out or stamps what the engine decides, and nothing reads it through a formula.
  const decided = new Set<string>(LEAVE_DECIDED);
  context.tables.forEach((other) => {
    const pointsAtRequest = new Set(other.columns.filter((column) => column.type === 'fk' && column.references === table.ref).map((column) => column.ref));
    const reads = (name: string): boolean => {
      if (other.ref === table.ref && decided.has(name)) return true;
      const [link, column] = name.split('.');
      return column !== undefined && link !== undefined && pointsAtRequest.has(link) && decided.has(column);
    };
    other.columns.forEach((column) => {
      const rules = column.rules;
      if (rules === undefined) return;
      const where = () => [...at('leave'), 'decided', other.ref, column.ref];
      if (other.ref === table.ref && decided.has(column.ref) && (rules['formula'] !== undefined || rules['stamp'] !== undefined)) {
        out.push({ path: where(), message: `"${table.ref}.${column.ref}" is decided by the leave rules: no formula or stamp writes it` });
      }
      if (rules['formula'] !== undefined && context.formulaColumns(rules['formula'] as never).some(reads)) {
        out.push({ path: where(), message: `the formula of "${other.ref}.${column.ref}" reads a column the leave rules decide, which it would read before they have` });
      }
      const stamp = rules['stamp'];
      if (isDoc(stamp)) {
        const on = Array.isArray(stamp['on']) ? stamp['on'] : [stamp['on']];
        const watched = on.flatMap((one) => (isDoc(one) && Array.isArray(one['columns']) ? one['columns'].map(String) : []));
        if (watched.some(reads)) out.push({ path: where(), message: `the stamp of "${other.ref}.${column.ref}" watches a column the leave rules decide` });
      }
    });
    // A move of another row must not reach into a leave table.
    const otherStates = other.states;
    if (isDoc(otherStates) && Array.isArray(otherStates['effects'])) {
      otherStates['effects'].forEach((effect, e) => {
        if (leaveRefs.has(other.ref)) out.push({ path: [...at('leave'), 'effects', other.ref, e], message: `"${other.ref}" is a leave table: its moves carry no effects` });
        else if (isDoc(effect)) {
          const via = other.columns.find((column) => column.ref === effect['via']);
          if (via?.references !== undefined && leaveRefs.has(via.references)) out.push({ path: [...at('leave'), 'effects', other.ref, e], message: `a move of "${other.ref}" would change "${via.references}", a leave table` });
        }
      });
    }
  });

  // No other door writes them.
  context.publicAccess.forEach((entry, e) => {
    if (leaveRefs.has(entry.table)) out.push({ path: ['publicAccess', e, 'table'], message: `"${entry.table}" is a leave table: it has no public door` });
  });
  context.automations.forEach((automation, a) => {
    const trigger = isDoc(automation.trigger) ? automation.trigger['table'] : undefined;
    for (const action of actionsOf(automation.graph)) {
      const written = action['kind'] === 'record.update' ? trigger : action['kind'] === 'record.create' ? action['table'] : undefined;
      if (typeof written === 'string' && leaveRefs.has(written)) out.push({ path: ['automations', a, 'graph'], message: `a rule writes "${written}", a leave table: only its own actions do` });
    }
  });
  context.roles.forEach((role, r) => {
    for (const grant of role.permissions ?? []) {
      const match = /^table:@([^:]+):(.+)$/.exec(grant);
      if (match === null) continue;
      const [ref, action] = [match[1]!, match[2]!];
      const kept = keptRefs.has(ref) && ['create', 'update', 'delete', 'import', '*'].includes(action);
      const request = ref === table.ref && ['update', 'delete', 'import', '*'].includes(action);
      if (kept || request) out.push({ path: ['roles', r, 'permissions'], message: `the role "${role.key}" holds ${grant}: leave rows change only through their own actions` });
    }
  });

  // Whose a row is: the person it is about, and nobody a hand-over could move it to.
  for (const ref of [table.ref, ...LEAVE_KEPT_KEYS.filter((key) => key !== 'covers' && !LEAVE_NO_PERSON.includes(key)).map(refOf)]) {
    const of = byRef.get(ref);
    if (of === undefined) continue;
    const ways = of.belongs ?? [];
    const only = ways[0];
    if (ways.length !== 1 || !isDoc(only) || only['column'] !== 'person_user_id' || only['identity'] !== true || Object.keys(only).length !== 2) {
      out.push({ path: here('belongs', ref), message: `"${ref}" belongs to the person it is about: "belongs": [{ "column": "person_user_id", "identity": true }]` });
    }
  }
  for (const key of LEAVE_NO_PERSON) {
    const of = byRef.get(refOf(key));
    if (of?.belongs !== undefined) out.push({ path: here('belongs', of.ref), message: `"${of.ref}" is the company's record of a run: it belongs to nobody` });
  }

  // The report's switch is a setting: a yes-or-no column of a table that is none of the leave tables.
  const switched = rule.absenceByTeam;
  if (switched !== undefined) {
    const of = byRef.get(switched.table);
    const column = of?.columns.find((one) => one.ref === switched.column);
    if (of === undefined) out.push({ path: here('absenceByTeam', 'table'), message: `"${switched.table}" is not a table of this app` });
    else if (leaveRefs.has(of.ref) || named.includes(of.ref)) out.push({ path: here('absenceByTeam', 'table'), message: `"${of.ref}" is a leave table: the report's switch is a setting of the app's settings table` });
    else if (column === undefined) out.push({ path: here('absenceByTeam', 'column'), message: `"${of.ref}" has no column "${switched.column}"` });
    else if (column.type !== 'bool') out.push({ path: here('absenceByTeam', 'column'), message: `"${of.ref}.${switched.column}" switches the report on or off: make it bool` });
  }
  return out;
}
