/*
 * VENDORED VERBATIM from packages/manifest/src/expiry-notice.ts.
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
 * `expiryNotice`: THE HOLDERS OF A READ-LOGGED TABLE ARE TOLD ITS ROWS RUN OUT,
 * and told nothing else.
 *
 * ```json
 * { "ref": "confidential_documents", "access": "named", "readLog": { "subject": "employee_id" },
 *   "expiryNotice": { "column": "expires_on", "days": 60 } }
 * ```
 *
 * No rule may name a read-logged table, so a rule cannot say "a document runs
 * out soon". With this word, each morning on the install's clock Adminium
 * counts the rows whose `column` falls within `days` of today, writes one entry
 * to the read log as itself ("counted N rows for an expiry notice"), and only
 * then sends one message of the outbox kind {@link RECORDS_EXPIRING_KIND} to
 * each holder of the app's roles that names a read of this table. A log that
 * cannot be written sends nothing. The message holds the count and the first
 * date and nothing else: no row, name, title or kind. It is about its
 * recipient's own row of `staffAccounts`, keeps the two figures in the
 * outbox's `was` column (read by the template as `{{expiring.count}}` and
 * `{{expiring.first}}`), and goes once for the same count and first date.
 *
 * Opt-in, on an app's read-logged table only, never an add-on's.
 */
import { z } from 'zod';

import { refSchema, type ReferenceIssue } from './refs.ts';

/** The outbox kind an expiry notice is sent as. */
export const RECORDS_EXPIRING_KIND = 'records-expiring';

/** The longest look ahead: a year and a day. */
export const EXPIRY_NOTICE_DAYS_MAX = 366;

export const expiryNoticeSchema = z
  .object({
    column: refSchema,
    days: z.number().int().min(1).max(EXPIRY_NOTICE_DAYS_MAX),
  })
  .strict();
export type ExpiryNotice = z.infer<typeof expiryNoticeSchema>;

interface NoticeTable {
  ref: string;
  columns: readonly { ref: string; type?: string | undefined; role?: string | undefined }[];
  readLog?: unknown;
  expiryNotice?: ExpiryNotice | undefined;
}

interface NoticeManifest {
  kind?: string | undefined;
  requiredSchema: { tables: readonly NoticeTable[] };
  outbox?: { kinds: Readonly<Record<string, string>>; columns: { repeatKey?: string | undefined; was?: string | undefined }; recipient: { table: string }; channels?: Readonly<Record<string, string>> | undefined } | undefined;
  staffAccounts?: { table: string } | undefined;
}

/** Everything wrong with the manifest's expiry notices, as the manifest can see it. */
export function expiryNoticeIssues(m: NoticeManifest): ReferenceIssue[] {
  const out: ReferenceIssue[] = [];
  m.requiredSchema.tables.forEach((table, t) => {
    const rule = table.expiryNotice;
    if (rule === undefined) return;
    const here = (...rest: (string | number)[]) => ['requiredSchema', 'tables', t, 'expiryNotice', ...rest];
    if (m.kind === 'add-on') {
      out.push({ path: here(), message: '"expiryNotice" is not read on an add-on\'s table' });
      return;
    }
    if (table.readLog === undefined) out.push({ path: here(), message: 'an expiry notice is a count of a read-logged table: a rule can tell of any other table\'s rows' });
    const column = table.columns.find((one) => one.ref === rule.column);
    if (column === undefined) out.push({ path: here('column'), message: `"${rule.column}" is not a column of "${table.ref}"` });
    else if (column.type !== 'date') out.push({ path: here('column'), message: `"${table.ref}.${rule.column}" is not a date: an expiry notice counts the days to it` });
    const box = m.outbox;
    if (box === undefined) {
      out.push({ path: here(), message: 'an expiry notice is sent through the app\'s outbox, and the app has none' });
      return;
    }
    if (box.kinds[RECORDS_EXPIRING_KIND] === undefined) out.push({ path: here(), message: `the outbox has no "${RECORDS_EXPIRING_KIND}" kind: an expiry notice is sent as it` });
    else if (box.channels?.[RECORDS_EXPIRING_KIND] === 'sms') out.push({ path: here(), message: `an expiry notice is an email: "${RECORDS_EXPIRING_KIND}" is sent as a text` });
    if (box.columns.repeatKey === undefined) out.push({ path: here(), message: 'an expiry notice goes once for the same count and date, kept in the outbox\'s repeatKey column, and none is named' });
    if (box.columns.was === undefined) out.push({ path: here(), message: 'an expiry notice keeps its count and first date in the outbox\'s was column, and none is named' });
    if (m.staffAccounts === undefined || m.staffAccounts.table !== box.recipient.table) {
      out.push({ path: here(), message: 'an expiry notice goes to each holder\'s own row of staffAccounts: the outbox\'s recipient is that table' });
    }
  });
  return out;
}
