/*
 * VENDORED VERBATIM from packages/manifest/src/legal.ts.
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
 * `legal` — THE LEGAL TEXTS AN APP SHOWS ITS CUSTOMERS, KEPT BY ADMINIUM.
 *
 * ```json
 * "legal": {
 *   "kinds": ["legal_notice", "privacy", "terms", "withdrawal_info"],
 *   "whenEu": ["withdrawal_info"],
 *   "eu": { "table": "settings", "column": "eu_on" },
 *   "identity": { "table": "settings", "name": "shop_name", "address": ["street", "city"], "email": "shop_email" }
 * }
 * ```
 *
 * The owner writes the texts in Studio, per install of the app, and publishes
 * them as numbered versions; the app reads the newest from Adminium's public
 * legal read, which is open on every customer surface (a closed one, one for
 * signed-in customers only, one switched off) because the app says it has
 * legal pages by carrying this block.
 *
 * - `kinds`: the texts the app shows. Each is needed: while one is empty the
 *   owner is told so (never anything paused).
 * - `whenEu` (of `kinds`): needed only while the app sells to consumers in
 *   the EU, which `eu` names: a yes/no (or 0/1) column of the app's one-row
 *   settings table. Without `eu`, or when it cannot be read, they are needed.
 * - `identity`: where the app's own settings keep the business's name,
 *   address and e-mail. Read live, and only while the owner has not written
 *   the business in Studio; never another install's.
 * - `import`: where an earlier version of the app kept its texts, copied once
 *   per install into Adminium by the install or update that brings it
 *   (settings columns become version 1; a table of numbered versions keeps
 *   its numbers, dates and publisher). With `identity`, the business named
 *   by columns the earlier version kept is copied too, while Studio has none.
 *
 * An order's column takes the version its customer was shown with
 * `rules: { legalVersion: { acceptedAt: "terms_accepted_at" } }` (see
 * `legalVersionRuleSchema`).
 *
 * Pure.
 */
import { z } from 'zod';

import { refSchema, type ColumnShape, type ReferenceIssue, type TableIndex } from './refs.ts';

/** The kinds of legal text Adminium keeps, a closed list. */
export const LEGAL_TEXT_KINDS = ['legal_notice', 'privacy', 'terms', 'withdrawal_info'] as const;
export type LegalTextKind = (typeof LEGAL_TEXT_KINDS)[number];

/** The first Adminium that keeps an app's legal texts. If the release number moves, this line moves. */
export const LEGAL_FLOOR = '0.3.86';

/** The grant an app's role carries to write and publish its own install's legal texts and business. */
export const LEGAL_EDIT_GRANT = 'legal:@:edit';

const kindSchema = z.enum(LEGAL_TEXT_KINDS);
const kindsSchema = z.array(kindSchema).min(1).max(LEGAL_TEXT_KINDS.length);

/** Columns of one table, by the kind of text each holds. */
const columnsByKind = z
  .object({ legal_notice: refSchema.optional(), privacy: refSchema.optional(), terms: refSchema.optional(), withdrawal_info: refSchema.optional() })
  .strict()
  .refine((columns) => Object.keys(columns).length > 0, 'name at least one kind');

/**
 * Where an earlier version kept its texts: columns of its one-row settings
 * table, or a table of numbered versions whose numbers, dates and publisher
 * are copied as they are.
 */
export const legalIdentitySourceSchema = z
  .object({
    /** The app's one-row settings table. */
    table: refSchema,
    name: refSchema,
    /** The address, as the columns that hold its lines, in order. */
    address: z.array(refSchema).min(1).max(6).optional(),
    email: refSchema.optional(),
    phone: refSchema.optional(),
  })
  .strict();

/** Where an earlier version's business identity was kept: copied once, while Studio has none. */
const importIdentitySchema = legalIdentitySourceSchema;

export const legalImportSchema = z.union([
  z.object({ settings: z.object({ table: refSchema, columns: columnsByKind }).strict(), identity: importIdentitySchema.optional() }).strict(),
  z
    .object({
      versions: z
        .object({
          table: refSchema,
          number: refSchema,
          publishedAt: refSchema,
          publishedBy: refSchema.optional(),
          columns: columnsByKind,
        })
        .strict(),
      identity: importIdentitySchema.optional(),
    })
    .strict(),
]);

/**
 * `rules.legalVersion` — THE LEGAL TEXTS AN ORDER WAS PLACED UNDER.
 *
 * On a nullable text column of a table customers create rows of (an order, a
 * booking, a proposal's acceptance). The browser writes the version number
 * of the texts it showed (`version` of the public legal read); Adminium
 * keeps the version's own id in its place, and only:
 *
 *  - the install's newest version, or the one it replaced while that was
 *    published less than two hours ago (a tab left open through a publish);
 *    anything else is refused (409 `LEGAL_VERSION_MOVED`), and the page reads
 *    the texts again;
 *  - on a create: the column is never changed afterwards, by anyone;
 *  - a public create that sends none takes the newest version, marked as
 *    assumed in `assumed` (an old tab or an old customer build);
 *  - a create by staff, a rule or an import of new rows takes the newest
 *    version when it names none, and is never stamped as accepted.
 *
 * `acceptedAt` (a nullable timestamptz of the same table) takes the moment a
 * customer's write gave the version; `assumed` (a nullable bool) is set when
 * the version was not sent. Both are Adminium's: nobody else writes them.
 * Rows brought in as history (sample data, an undo) keep what they carry.
 */
export const legalVersionRuleSchema = z.union([
  z.literal(true),
  z.object({ acceptedAt: refSchema.optional(), assumed: refSchema.optional() }).strict(),
]);
export type LegalVersionRule = z.infer<typeof legalVersionRuleSchema>;

/** How many characters a version's id takes (`lgv_` and 26 more). */
export const LEGAL_VERSION_ID_LENGTH = 30;

/** The rule's two columns, spelled out. */
export function legalVersionColumns(rule: LegalVersionRule | undefined): { acceptedAt?: string | undefined; assumed?: string | undefined } | null {
  if (rule === undefined) return null;
  return rule === true ? {} : { acceptedAt: rule.acceptedAt, assumed: rule.assumed };
}

export const legalSchema = z
  .object({
    kinds: kindsSchema,
    whenEu: kindsSchema.optional(),
    eu: z.object({ table: refSchema, column: refSchema }).strict().optional(),
    identity: legalIdentitySourceSchema.optional(),
    import: legalImportSchema.optional(),
  })
  .strict();

export type Legal = z.infer<typeof legalSchema>;
export type LegalIdentitySource = z.infer<typeof legalIdentitySourceSchema>;
export type LegalImport = z.infer<typeof legalImportSchema>;

/** The source of an import, whichever kind it is. */
export function legalImportSource(legalImport: LegalImport): { kind: 'settings' | 'versions'; table: string; columns: { [kind in LegalTextKind]?: string | undefined } } {
  return 'settings' in legalImport
    ? { kind: 'settings', table: legalImport.settings.table, columns: legalImport.settings.columns }
    : { kind: 'versions', table: legalImport.versions.table, columns: legalImport.versions.columns };
}

/** What may hold a line of text: words, or a fixed list. */
const TEXT_TYPES: readonly string[] = ['text', 'enum'];
/** What may hold a long text. */
const LONG_TYPES: readonly string[] = ['text'];
/** What may say yes or no. */
const SWITCH_TYPES: readonly string[] = ['bool', 'int'];

/** The kinds an install needs, given whether it sells to consumers in the EU (null: not known, so needed). */
export function neededLegalKinds(legal: Pick<Legal, 'kinds' | 'whenEu'>, eu: boolean | null): LegalTextKind[] {
  const onlyEu = new Set(legal.whenEu ?? []);
  return legal.kinds.filter((kind) => eu !== false || !onlyEu.has(kind));
}

/** Everything wrong with an app's `legal`, checked against its own tables and columns. */
export function legalIssues<C extends ColumnShape & { type: string }>(m: { legal?: Legal | undefined }, index: TableIndex<C>): ReferenceIssue[] {
  const legal = m.legal;
  if (legal === undefined) return [];
  const out: ReferenceIssue[] = [];
  const at = (...rest: (string | number)[]) => ['legal', ...rest];
  legal.kinds.forEach((kind, k) => {
    if (legal.kinds.indexOf(kind) !== k) out.push({ path: at('kinds', k), message: `"${kind}" is named twice` });
  });
  (legal.whenEu ?? []).forEach((kind, k) => {
    if (!legal.kinds.includes(kind)) out.push({ path: at('whenEu', k), message: `"${kind}" is not one of the kinds the app shows` });
    if ((legal.whenEu ?? []).indexOf(kind) !== k) out.push({ path: at('whenEu', k), message: `"${kind}" is named twice` });
  });
  if (legal.whenEu !== undefined && legal.eu === undefined) out.push({ path: at('eu'), message: 'name the setting that says the app sells to consumers in the EU' });
  const column = (table: string, ref: string, types: readonly string[], path: (string | number)[]): void => {
    if (index.table(table) === undefined) {
      out.push({ path, message: `"${table}" is not a table of this app` });
      return;
    }
    const found = index.column(table, ref);
    if (found === undefined) out.push({ path, message: `"${table}" has no column "${ref}"` });
    else if (!types.includes(found.type)) out.push({ path, message: `"${table}.${ref}" is a ${found.type} column, which cannot hold this` });
  };
  if (legal.eu !== undefined) column(legal.eu.table, legal.eu.column, SWITCH_TYPES, at('eu', 'column'));
  const identityIssues = (source: LegalIdentitySource, base: (string | number)[]): void => {
    const { table, name, address, email, phone } = source;
    if (index.table(table) === undefined) out.push({ path: [...base, 'table'], message: `"${table}" is not a table of this app` });
    else {
      column(table, name, TEXT_TYPES, [...base, 'name']);
      (address ?? []).forEach((ref, a) => {
        column(table, ref, TEXT_TYPES, [...base, 'address', a]);
        if ((address ?? []).indexOf(ref) !== a) out.push({ path: [...base, 'address', a], message: `"${ref}" is named twice` });
      });
      if (email !== undefined) column(table, email, TEXT_TYPES, [...base, 'email']);
      if (phone !== undefined) column(table, phone, TEXT_TYPES, [...base, 'phone']);
    }
  };
  if (legal.identity !== undefined) identityIssues(legal.identity, at('identity'));
  if (legal.import?.identity !== undefined) identityIssues(legal.import.identity, at('import', 'identity'));
  if (legal.import !== undefined) {
    const source = 'settings' in legal.import ? legal.import.settings : legal.import.versions;
    const base = 'settings' in legal.import ? at('import', 'settings') : at('import', 'versions');
    if (index.table(source.table) === undefined) out.push({ path: [...base, 'table'], message: `"${source.table}" is not a table of this app` });
    else {
      for (const [kind, ref] of Object.entries(source.columns)) {
        if (ref === undefined) continue;
        if (!legal.kinds.includes(kind as LegalTextKind)) out.push({ path: [...base, 'columns', kind], message: `"${kind}" is not one of the kinds the app shows` });
        column(source.table, ref, LONG_TYPES, [...base, 'columns', kind]);
      }
      if ('versions' in legal.import) {
        const { number, publishedAt, publishedBy } = legal.import.versions;
        column(source.table, number, ['int', 'bigint'], [...base, 'number']);
        column(source.table, publishedAt, ['timestamptz', 'date'], [...base, 'publishedAt']);
        if (publishedBy !== undefined) column(source.table, publishedBy, TEXT_TYPES, [...base, 'publishedBy']);
      }
    }
  }
  return out;
}

/** A table's rows written below another row's create (a public entry's `children`), two levels at most. */
interface LegalVersionChildren {
  readonly [table: string]: { via: string; children?: LegalVersionChildren | undefined };
}

/** What a public entry and a column with `rules.legalVersion` must agree on. */
interface LegalVersionEntry {
  table: string;
  methods: readonly string[];
  writable?: readonly string[] | undefined;
  children?: LegalVersionChildren | undefined;
}

/**
 * Why a table with an order-version column is never written inside another
 * row's save: the version is judged by a before hook as each of its rows is
 * written, and a save of a row with the rows below it, or a ledger's posting,
 * runs no before hook for the rows it writes (it refuses them when it comes).
 */
export const LEGAL_VERSION_WRITTEN_ALONE = 'keeps the legal texts an order was placed under, judged as each of its rows is written alone';

/**
 * Everything wrong with the app's order-version columns as its public
 * entries meet them: an entry that adds rows of such a table names the
 * column among what it writes (else the version shown could never arrive),
 * and never the moment or the mark Adminium writes beside it; and no entry
 * adds its rows below another row's create (`children`), which a save of a
 * row with its children refuses.
 */
export function legalVersionEntryIssues(m: {
  requiredSchema: { tables: readonly { ref: string; columns: readonly { ref: string; rules?: { legalVersion?: LegalVersionRule | undefined } | undefined }[] }[] };
  publicAccess?: readonly LegalVersionEntry[] | undefined;
}): ReferenceIssue[] {
  const out: ReferenceIssue[] = [];
  const byTable = new Map<string, { column: string; acceptedAt?: string | undefined; assumed?: string | undefined }>();
  for (const table of m.requiredSchema.tables) {
    for (const column of table.columns) {
      const rule = legalVersionColumns(column.rules?.legalVersion);
      if (rule !== null && !byTable.has(table.ref)) byTable.set(table.ref, { column: column.ref, ...rule });
    }
  }
  if (byTable.size === 0) return out;
  (m.publicAccess ?? []).forEach((entry, e) => {
    const walk = (children: LegalVersionChildren | undefined, base: (string | number)[]): void => {
      for (const [name, child] of Object.entries(children ?? {})) {
        if (byTable.has(name)) out.push({ path: [...base, name], message: `"${name}" ${LEGAL_VERSION_WRITTEN_ALONE}: its rows cannot come below another row's create` });
        walk(child.children, [...base, name, 'children']);
      }
    };
    walk(entry.children, ['publicAccess', e, 'children']);
    const found = byTable.get(entry.table);
    if (found === undefined) return;
    // The moment and the mark are Adminium's: no entry that writes rows names them, whatever it does to them.
    if (entry.methods.some((method) => method === 'POST' || method === 'PATCH' || method === 'PUT' || method === 'BATCH')) {
      for (const [side, ref] of [['moment the customer accepted the texts', found.acceptedAt], ['mark that the version was taken for the customer', found.assumed]] as const) {
        if (ref !== undefined && (entry.writable ?? []).includes(ref)) {
          out.push({ path: ['publicAccess', e, 'writable'], message: `"${ref}" is the ${side}, which Adminium writes beside "${found.column}": an entry never writes it` });
        }
      }
    }
    if (!entry.methods.some((method) => method === 'POST' || method === 'PUT' || method === 'BATCH')) return;
    if (entry.writable === undefined) {
      out.push({ path: ['publicAccess', e, 'writable'], message: `"${entry.table}" keeps the legal texts an order was placed under: name what the entry writes, "${found.column}" among it` });
      return;
    }
    if (!entry.writable.includes(found.column)) out.push({ path: ['publicAccess', e, 'writable'], message: `an entry that adds "${entry.table}" rows writes "${found.column}", the legal texts its customer was shown` });
  });
  return out;
}
