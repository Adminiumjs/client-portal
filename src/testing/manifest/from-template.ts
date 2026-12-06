/*
 * VENDORED VERBATIM from packages/manifest/src/from-template.ts.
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
 * `fromTemplate`: A ROW MADE FROM A TEMPLATE GETS THE TEMPLATE'S TASKS, in the
 * same write, whichever door makes it.
 *
 * ```json
 * { "ref": "checklists",
 *   "fromTemplate": { "column": "template_id", "tasks": "template_tasks", "children": "checklist_tasks",
 *                     "copy": ["group_name", "title", "position", "offset_days", "visible_offset_days"] } }
 * ```
 *
 * `column` is this table's link to a template (a row of the table it points
 * at). `tasks` is the table of each template's own rows, linked to the
 * template; `children` the table of this row's, linked to it. A row created
 * with `column` filled gets one `children` row for each of that template's
 * `tasks` rows, in their order, with the `copy` columns' values, made as any
 * row of `children` is, by the same write. Each link is the one link that
 * table has to the other, so neither is named.
 *
 * Opt-in: a table without the word is written exactly as before. An app's
 * word only, never an add-on's.
 */
import { z } from 'zod';

import { refSchema, type ReferenceIssue } from './refs.ts';

/** The most rows one template hands over: a longer one refuses the write. */
export const FROM_TEMPLATE_MAX = 100;

export const fromTemplateSchema = z
  .object({
    column: refSchema,
    tasks: refSchema,
    children: refSchema,
    copy: z.array(refSchema).min(1).max(16),
  })
  .strict();
export type FromTemplate = z.infer<typeof fromTemplateSchema>;

interface TemplateColumn {
  ref: string;
  type?: string | undefined;
  role?: string | undefined;
  references?: string | undefined;
}

interface TemplateTable {
  ref: string;
  columns: readonly TemplateColumn[];
  fromTemplate?: FromTemplate | undefined;
  leave?: unknown;
}

/** The one column of `table` linking to `to`, or why there is not exactly one. */
export function onlyLink(table: TemplateTable, to: string): string | { count: number } {
  const links = table.columns.filter((column) => column.type === 'fk' && column.references === to);
  return links.length === 1 ? links[0]!.ref : { count: links.length };
}

/** Everything wrong with a table's `fromTemplate`, as the manifest can see it. */
export function fromTemplateIssues(table: TemplateTable, rule: FromTemplate, tables: readonly TemplateTable[], kind: string, at: (...rest: (string | number)[]) => (string | number)[]): ReferenceIssue[] {
  const out: ReferenceIssue[] = [];
  const here = (...rest: (string | number)[]) => at('fromTemplate', ...rest);
  if (kind === 'add-on') return [{ path: here(), message: '"fromTemplate" is not read on an add-on\'s table' }];
  if (table.leave !== undefined) out.push({ path: here(), message: 'a table of leave requests is written through its own door: it is made from no template' });
  const byRef = new Map(tables.map((one) => [one.ref, one]));
  const link = table.columns.find((column) => column.ref === rule.column);
  if (link === undefined || link.type !== 'fk' || link.references === undefined) {
    out.push({ path: here('column'), message: `"${rule.column}" is not a link of "${table.ref}": a template is the row it points at` });
    return out;
  }
  const template = link.references;
  const tasks = byRef.get(rule.tasks);
  const children = byRef.get(rule.children);
  if (tasks === undefined) out.push({ path: here('tasks'), message: `"${rule.tasks}" is not a table of this app` });
  if (children === undefined) out.push({ path: here('children'), message: `"${rule.children}" is not a table of this app` });
  if (tasks === undefined || children === undefined) return out;
  if (rule.children === table.ref || rule.children === rule.tasks || rule.tasks === table.ref) out.push({ path: here(), message: 'the template\'s rows, this row\'s rows and this table are three tables' });
  const taskLink = onlyLink(tasks, template);
  if (typeof taskLink !== 'string') out.push({ path: here('tasks'), message: `"${rule.tasks}" has ${String(taskLink.count)} links to "${template}": a template's rows have exactly one` });
  const childLink = onlyLink(children, table.ref);
  if (typeof childLink !== 'string') out.push({ path: here('children'), message: `"${rule.children}" has ${String(childLink.count)} links to "${table.ref}": this row's rows have exactly one` });
  if (children.leave !== undefined) out.push({ path: here('children'), message: 'a table of leave requests is written through its own door: no template makes its rows' });
  const seen = new Set<string>();
  rule.copy.forEach((ref, c) => {
    if (seen.has(ref)) out.push({ path: here('copy', c), message: `"${ref}" is copied twice` });
    seen.add(ref);
    const from = tasks.columns.find((column) => column.ref === ref);
    const to = children.columns.find((column) => column.ref === ref);
    if (from === undefined) out.push({ path: here('copy', c), message: `"${ref}" is not a column of "${rule.tasks}"` });
    if (to === undefined) out.push({ path: here('copy', c), message: `"${ref}" is not a column of "${rule.children}"` });
    if (ref === childLink || ref === taskLink || from?.role === 'pk' || to?.role === 'pk') out.push({ path: here('copy', c), message: `"${ref}" is a key or a link: a copy carries what a task says` });
  });
  return out;
}
