/*
 * VENDORED VERBATIM from packages/manifest/src/people.ts.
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
 * THE PEOPLE AN APP KEEPS (`people`), AND THE TABLES THE LAW KEEPS (`keep`).
 *
 * `people` is one top-level list, an entry per table of the app that holds
 * people (or companies): "this table is people; this column is the address,
 * this the name, this the consent". E-mail to contacts, a person's data by
 * address (find, export, erase), forms and chat all read it, so none of them
 * names an app's tables. It is a list beside `outbox` and `publicAccess`
 * rather than a word on the table because an entry reaches other tables too:
 * the copies of a person kept on them.
 *
 * Much of it was said before, per feature: the outbox's `recipient` names its
 * people table and that table's address column, and a public entry's claim
 * names the address a person signs in with. The validator holds the three
 * equal, so they cannot drift apart.
 *
 * An entry:
 *  - `table`, and `kind`: `people`, or `companies` (a company may have no
 *    address of its own; its people are mailed);
 *  - `email`: the address column (a `people` entry has one, or a `phone`);
 *  - `phone`: the column that holds the person's mobile number, for texts, the
 *    text stop list and an erasure by phone. A person may be known by it alone:
 *    a `people` entry that names it needs no `email`;
 *  - `name`: the column that names the person (default: the table's
 *    `keyField`, never the address column; a name kept in parts is joined
 *    by a formula column of the app's); `company`: a link to the company
 *    they work for;
 *  - `language`: a column of the table with the language they are written to
 *    in (a table that keeps it only on an order adds one, filled when the
 *    person is made), and
 *    `firstName`: a column, or `firstWordOfName` (the name's first word), for
 *    a mail's `{{first_name}}`;
 *  - `consent`: a yes/no column that mirrors one purpose of the consent log
 *    (`newsletter` or `surveys`). With none, the consent log alone holds it;
 *  - `copies`: columns on OTHER tables that hold this person's address, name or phone
 *    (a quote's recipient, a signer), or other details of theirs (`details`,
 *    in text or JSON: a design's words), each with the link back to the person
 *    when there is one. Found and exported with the person, and blanked when
 *    they are erased (but not on a table the law keeps). A copy may sit on a
 *    table of an add-on the app requires (`addOn`): its `via` is then the
 *    app's own link into that table (`order_lines.design_id`), on a table of
 *    the app that reaches the person (the people table itself, one of the
 *    entry's copy tables, or a table linking to one of those): the rows the
 *    person's own rows name through it are theirs. On a table of the app's
 *    own, `via` may be a chain of links through one or two parent rows
 *    (`["order_id", "customer_id"]`: an order line is theirs because its
 *    order is);
 *  - `customer`: a yes/no or number column that says the person is a customer
 *    (a count of won deals), for "existing customers";
 *  - `optOutMark`: the moment the app's own screen showed the person the line
 *    "you can say no to our mail" where it took their address. Declaring it
 *    says the app's staff screens show that line; it is a strict stamp, so
 *    no writer can set it by hand: only a signed-in staff member's save on
 *    such a screen sets it (or the carry below), never a public page. Only marked rows may be mailed
 *    as existing customers. `{column, carryFrom: {table, column}}` also names
 *    the mark of the row a person is made from (a claimed enquiry's), copied
 *    in the save that makes them;
 *  - `carry`: what an app update carries over once (see `carrySchema`);
 *  - `lead` (a `companies` entry only): where a found company's details go —
 *    its number, website, phone, address, activity, about, and the staff
 *    member who owns it — each a column of the table (see `leadSchema`).
 *
 * The consent column is not the outbox's `recipient.optIn`: that is a switch
 * for service mail (a reminder), and the two may differ.
 *
 * `keep` is a table word: `{law: <reason>}` says the law makes the business
 * keep the table's rows (an invoice: tax law). An erasure leaves such rows as
 * they are, the person's copies on them included, and lists them under
 * "What stays" with the reason. It is not `states.noDelete`: that refuses a
 * delete of a row in some states (a sent invoice is voided, not deleted) and
 * says nothing of the law, nor of a row's other states.
 *
 * Pure.
 */
import { z } from 'zod';

import { bcp47TagSchema, refSchema, type ReferenceIssue, type TableIndex } from './refs.ts';

/** What a people entry holds. */
export const PEOPLE_KINDS = ['people', 'companies'] as const;
/** The purposes a consent column may mirror: one each. */
export const CONSENT_PURPOSES = ['newsletter', 'surveys'] as const;
/** A first name read as the first word of the name column. */
export const FIRST_WORD_OF_NAME = 'firstWordOfName';
/**
 * What a copy of a person holds. `details`: anything else of theirs kept on
 * the row, in a `text` or a `json` column (the words and choices of a design
 * they made, `{"line1": "Mum & Dad 1985"}`). It finds nobody: its row is
 * theirs by a link, as every copy's is. A `json` column holds only details.
 */
export const COPY_HOLDS = ['email', 'name', 'phone', 'details'] as const;
/** The most people tables one app declares, and copies one entry lists. */
export const PEOPLE_MAX = 8;
export const PEOPLE_COPIES_MAX = 32;

/** Why the law keeps a table's rows: each is a reason "What stays" names, in the reader's language. */
export const KEPT_BY_LAW_REASONS = ['tax', 'health', 'contract', 'safety'] as const;
export type KeptByLawReason = (typeof KEPT_BY_LAW_REASONS)[number];

/** The longest consent sentence, in characters, and the highest version it may have. */
export const CONSENT_WORDING_MAX = 500;

/** A consent tick's `confirm` that asks only where the business's country expects a confirmed yes. */
export const CONFIRM_BY_COUNTRY = 'by-country';

/** A public entry's consent tick: the row's bool, the purpose, and the sentence shown with its version (see `public-access.ts`). */
export const publicConsentSchema = z
  .object({
    column: refSchema,
    purpose: z.enum(CONSENT_PURPOSES),
    /**
     * What a ticked box says. `yes` (the default): "Email me about new shows". `no`: "Don't send me a review
     * request", which records the person's "no" for the purpose. A no is safe to take from a stranger, where a
     * yes is not: it can only stop mail, and the person may switch it back on where they are signed in.
     */
    means: z.enum(['yes', 'no']).optional(),
    /**
     * A ticked yes counts only once the person confirms it by a click in a
     * mail (double opt-in). `true`: always. `by-country`: where the business
     * is in the EU or the EEA, by the country its owner set, else by the
     * database's time zone, else always. Until the click nothing is logged
     * and the tick's column stays off.
     */
    confirm: z.union([z.literal(true), z.literal(CONFIRM_BY_COUNTRY)]).optional(),
    wording: z
      .object({
        version: z.number().int().min(1).max(9999),
        text: z
          .record(bcp47TagSchema, z.string().min(1).max(CONSENT_WORDING_MAX))
          .refine((texts) => texts['en-US'] !== undefined, { message: 'the wording is given in several languages, en-US among them' }),
      })
      .strict(),
  })
  .strict();
export type PublicConsent = z.infer<typeof publicConsentSchema>;

/** What a text box is a yes to: texts about what the person booked or bought, or offers. Never one for the other. */
export const TEXT_CONSENT_CLASSES = ['service', 'marketing'] as const;

/**
 * A public entry's box for texts (`textConsent`), beside its e-mail tick and
 * never the same box. `column` is the row's own bool, `phone` the text column
 * of the same row that holds the number the answer is for, `class` what it
 * agrees to, and `wording` the sentence shown beside it with its version. It
 * starts unticked and nothing is ever refused for leaving it so.
 */
export const publicTextConsentSchema = z
  .object({
    column: refSchema,
    phone: refSchema,
    class: z.enum(TEXT_CONSENT_CLASSES),
    means: z.enum(['yes', 'no']).optional(),
    wording: z
      .object({
        version: z.number().int().min(1).max(9999),
        text: z
          .record(bcp47TagSchema, z.string().min(1).max(CONSENT_WORDING_MAX))
          .refine((texts) => texts['en-US'] !== undefined, { message: 'the wording is given in several languages, en-US among them' }),
      })
      .strict(),
  })
  .strict();
export type PublicTextConsent = z.infer<typeof publicTextConsentSchema>;

/** The most boxes for texts one entry draws: one per class. */
export const TEXT_CONSENT_BOXES_MAX = TEXT_CONSENT_CLASSES.length;

/**
 * An entry's boxes for texts: one box, or a list of one per class (a service
 * box and a separate marketing box). Each keeps its own column, wording and
 * version; `textConsentBoxes` reads either shape as the list.
 */
const textConsentListSchema = z.array(publicTextConsentSchema).min(1).max(TEXT_CONSENT_BOXES_MAX);
export type PublicTextConsents = PublicTextConsent | PublicTextConsent[];
/** Read by its shape, so a box that is wrong says what is wrong with it (a union would say only "invalid"). */
export const publicTextConsentsSchema = z.unknown().transform((value, ctx): PublicTextConsents => {
  const parsed = (Array.isArray(value) ? textConsentListSchema : publicTextConsentSchema).safeParse(value);
  if (parsed.success) return parsed.data;
  for (const issue of parsed.error.issues) ctx.addIssue({ ...issue, code: 'custom', message: issue.message, path: issue.path } as never);
  return z.NEVER;
});

/** An entry's boxes for texts as a list: empty when it draws none. */
export function textConsentBoxes(value: PublicTextConsents | undefined): PublicTextConsent[] {
  if (value === undefined) return [];
  return Array.isArray(value) ? [...value] : [value];
}

/** A table's `keep`: the law keeps its rows, for this reason. */
export const keepSchema = z.object({ law: z.enum(KEPT_BY_LAW_REASONS) }).strict();
export type Keep = z.infer<typeof keepSchema>;

/** The most one-time carries one entry lists. */
export const PEOPLE_CARRY_MAX = 4;

/**
 * The opt-out mark with a second source: the mark of the row a person is made
 * from (a claimed enquiry's, onto the contact made of it), which the server's
 * door copies in the save that makes the person from that row.
 */
const optOutMarkSchema = z.object({ column: refSchema, carryFrom: z.object({ table: refSchema, column: refSchema }).strict().optional() }).strict();

/**
 * What an app update carries over once, from what the app kept before the
 * consent log and the do-not-email list:
 *  - `stopList`: every row whose column holds a value puts its address on the
 *    do-not-email list (an old "unsubscribed" mark);
 *  - `consent`: the newest answer each person gave on a linked table (an
 *    order's "news from the venue" tick, newest by `latest`) becomes their
 *    consent column's value, as a yes with no record, which the first send's
 *    review asks about.
 * Each is run by the update and adds nothing a second time. The columns it
 * reads are declared in the same manifest: an app keeps a column it carries
 * from for one more release, and drops it in the next.
 */
const carrySchema = z.union([
  z.object({ stopList: z.object({ column: refSchema }).strict() }).strict(),
  z.object({ consent: z.object({ from: refSchema, via: refSchema, column: refSchema, latest: refSchema }).strict() }).strict(),
]);
export type PeopleCarry = z.infer<typeof carrySchema>;

/**
 * Where a company's details go, on a `companies` entry: the columns a found
 * company is added with, or a company is filled in with. Every key is
 * optional; each names a text column with a width (a value is cut to it),
 * `country` one exactly 2 wide (ISO 3166-1 alpha-2 only), and `owner` a
 * column that holds a staff member (`rules.staff`), set to whoever adds it.
 */
export const leadSchema = z
  .object({
    number: refSchema.optional(),
    website: refSchema.optional(),
    phone: refSchema.optional(),
    address: z
      .object({
        lines: refSchema.optional(),
        town: refSchema.optional(),
        region: refSchema.optional(),
        postalCode: refSchema.optional(),
        country: refSchema.optional(),
      })
      .strict()
      .optional(),
    activity: refSchema.optional(),
    about: refSchema.optional(),
    owner: refSchema.optional(),
  })
  .strict();
export type PeopleLead = z.infer<typeof leadSchema>;

/** The text columns a lead names, each with where it is written in the entry. */
export function leadTextColumns(lead: PeopleLead): { column: string; path: string[] }[] {
  const out: { column: string; path: string[] }[] = [];
  for (const key of ['number', 'website', 'phone', 'activity', 'about'] as const) if (lead[key] !== undefined) out.push({ column: lead[key], path: [key] });
  for (const key of ['lines', 'town', 'region', 'postalCode', 'country'] as const) {
    const column = lead.address?.[key];
    if (column !== undefined) out.push({ column, path: ['address', key] });
  }
  return out;
}

/** An app's link column, as `table.column`. */
export const LINK_PATH = /^([a-z][a-z0-9_]*)\.([a-z][a-z0-9_]*)$/;

/** The fewest and the most links a copy's chain follows: one or two parent rows, then the person. */
export const COPY_CHAIN_MIN = 2;
export const COPY_CHAIN_MAX = 3;

/**
 * A copy of a person on another table. On a table of the app's own, `via`
 * is a link column of that table back to the person, when it has one. On a
 * table of an add-on the app requires (`addOn`), `via` is the app's own link
 * into that table, as `table.column`, and is always said.
 *
 * On a table of the app's own, `via` may instead be a chain of links, read in
 * order (`["order_id", "customer_id"]`): the first a link of the copy's table,
 * each next one a link of the table the one before points at, the last a
 * link to the person. The row is theirs when its parent row (or its parent's
 * parent) is linked to them: an order line's words are theirs because their
 * order is. Two or three links; a table is passed once, and the person's own
 * table only at the end. Only the chained copies of such a row are theirs,
 * nothing else of it: a row with no link of its own names nobody by itself.
 *
 * `from` (an add-on's table only) reaches rows one or two links further into
 * the add-on: the copy's table's own links, followed back to the table the
 * app's link names. A design's versions are the person's because their
 * design is (`table: "design_versions", from: ["design_id"]`), and a
 * version's files because their version is (`from: ["version_id",
 * "design_id"]`). A copy column that holds files takes its files with it.
 */
const copySchema = z
  .object({
    /** The add-on whose table holds the copy; absent, the table is the app's. */
    addOn: z.string().regex(/^[a-z][a-z0-9-]{1,79}$/, 'an add-on key').optional(),
    table: refSchema,
    column: refSchema,
    holds: z.enum(COPY_HOLDS),
    via: z.union([z.string().min(1).max(129), z.array(refSchema).min(COPY_CHAIN_MIN).max(COPY_CHAIN_MAX)]).optional(),
    from: z.array(refSchema).min(1).max(2).optional(),
    /**
     * Erased with the person even on a table the law keeps: a detail the record
     * of the sale does not need, held only to carry out the order (a phone
     * number for the carrier). The rest of a kept row stays as it was.
     */
    evenIfKept: z.literal(true).optional(),
  })
  .strict()
  .superRefine((copy, ctx) => {
    if (copy.addOn === undefined) {
      if (typeof copy.via === 'string' && !refSchema.safeParse(copy.via).success) ctx.addIssue({ code: 'custom', path: ['via'], message: 'a link column of the copy\'s table, back to the person' });
      if (copy.from !== undefined) ctx.addIssue({ code: 'custom', path: ['from'], message: 'a copy follows the add-on\'s own links ("from") only on a table of an add-on' });
    } else if (typeof copy.via !== 'string' || !LINK_PATH.test(copy.via)) {
      ctx.addIssue({ code: 'custom', path: ['via'], message: 'a copy on an add-on\'s table is reached through the app\'s link into it, as "table.column" (order_lines.design_id)' });
    }
  });
export type PeopleCopy = z.infer<typeof copySchema>;
export type PeopleAddOnCopy = PeopleCopy & { addOn: string; via: string };

/** Whether a copy sits on a table of an add-on. */
export const isAddOnCopy = (copy: PeopleCopy): copy is PeopleAddOnCopy => copy.addOn !== undefined;

/** The links a copy reaches the person through, parent by parent, when its `via` is a chain; null for a copy with one link or none. */
export const copyChain = (copy: Pick<PeopleCopy, 'addOn' | 'via'>): readonly string[] | null => (copy.addOn === undefined && Array.isArray(copy.via) ? copy.via : null);

export const peopleEntrySchema = z
  .object({
    table: refSchema,
    kind: z.enum(PEOPLE_KINDS),
    email: refSchema.optional(),
    /** The person's mobile number. From Adminium's first release with texts (`people.phone`). */
    phone: refSchema.optional(),
    name: refSchema.optional(),
    company: refSchema.optional(),
    language: refSchema.optional(),
    firstName: z.union([z.object({ column: refSchema }).strict(), z.literal(FIRST_WORD_OF_NAME)]).optional(),
    consent: z.object({ column: refSchema, purpose: z.enum(CONSENT_PURPOSES) }).strict().optional(),
    copies: z.array(copySchema).max(PEOPLE_COPIES_MAX).optional(),
    customer: refSchema.optional(),
    optOutMark: z.union([refSchema, optOutMarkSchema]).optional(),
    carry: z.array(carrySchema).min(1).max(PEOPLE_CARRY_MAX).optional(),
    lead: leadSchema.optional(),
  })
  .strict()
  .refine((entry) => entry.kind !== 'people' || entry.email !== undefined || entry.phone !== undefined, { message: 'a people table names the column that holds the address ("email")', path: ['email'] })
  .refine((entry) => entry.kind === 'people' || entry.phone === undefined, { message: 'a company\'s number is its details\' ("lead.phone"): "phone" is a person\'s mobile', path: ['phone'] })
  .refine((entry) => entry.kind === 'companies' || entry.lead === undefined, { message: 'a company\'s details ("lead") are said on a companies entry, not on a table of people', path: ['lead'] });
export type PeopleEntry = z.infer<typeof peopleEntrySchema>;

/** The opt-out mark's column, however the entry writes it. */
export function optOutMarkColumn(entry: Pick<PeopleEntry, 'optOutMark'>): string | undefined {
  return typeof entry.optOutMark === 'object' ? entry.optOutMark.column : entry.optOutMark;
}

export const peopleSchema = z
  .array(peopleEntrySchema)
  .min(1)
  .max(PEOPLE_MAX)
  .refine((entries) => new Set(entries.map((entry) => entry.table)).size === entries.length, { message: 'a table is declared as people once' });
export type People = z.infer<typeof peopleSchema>;

/** What the checks read of a column. */
interface PeopleColumn {
  ref: string;
  type: string;
  references?: string | undefined;
  maxLength?: number | undefined;
  rules?: { stamp?: { strict?: true | undefined } | undefined; addOnLink?: { addOn: string; table: string } | undefined; staff?: true | undefined } | undefined;
}

const NUMBERS = ['int', 'bigint', 'decimal', 'money', 'float'];

/**
 * Everything wrong with an app's `people` that the manifest can see: a table
 * or a column it lacks, a column of the wrong kind, and an address that is
 * not the one its outbox or its sign-in already names for the same table.
 */
export function peopleIssues<C extends PeopleColumn>(
  m: {
    people?: People | undefined;
    outbox?: { recipient: { table: string; email?: string | undefined } } | undefined;
    publicAccess?: readonly { table: string; claim?: unknown }[] | undefined;
    requiredSchema: { tables: readonly { ref: string; keyField?: string | undefined; columns?: readonly C[] }[] };
    addOns?: { requires?: readonly { key: string }[] | undefined } | undefined;
  },
  index: TableIndex<C>,
): ReferenceIssue[] {
  const out: ReferenceIssue[] = [];
  (m.people ?? []).forEach((entry, e) => {
    const at = (...rest: (string | number)[]) => ['people', e, ...rest];
    if (index.table(entry.table) === undefined) {
      out.push({ path: at('table'), message: `"${entry.table}" is not a table of this app` });
      return;
    }
    /** A column of `table`, of one of `types`; said by name when it is missing or of another kind. */
    const col = (table: string, ref: string, types: readonly string[], path: (string | number)[], what: string): PeopleColumn | undefined => {
      const found = index.column(table, ref);
      if (found === undefined) out.push({ path, message: `"${table}" has no column "${ref}"` });
      else if (!types.includes(found.type)) out.push({ path, message: `"${table}.${ref}" is not ${what}` });
      return found;
    };

    if (entry.email !== undefined) col(entry.table, entry.email, ['text'], at('email'), 'a text column (an address)');
    if (entry.phone !== undefined) {
      col(entry.table, entry.phone, ['text'], at('phone'), 'a text column (a phone number)');
      if (entry.phone === entry.email) out.push({ path: at('phone'), message: `"${entry.table}.${entry.phone}" is the address: a phone number is kept in a column of its own` });
    }
    const keyField = m.requiredSchema.tables.find((table) => table.ref === entry.table)?.keyField;
    const name = entry.name ?? keyField;
    if (name === undefined) out.push({ path: at('name'), message: `"${entry.table}" has no keyField: name the column that names a person ("name")` });
    else if (entry.name !== undefined) col(entry.table, entry.name, ['text'], at('name'), 'a text column');
    // A person is not named by their address: a table whose keyField is the address names the name column (a formula that joins two, when the name is kept in parts).
    if (name !== undefined && entry.phone !== undefined && name === entry.phone) out.push({ path: at('name'), message: `"${entry.table}" is named by its phone number ("${name}"${entry.name === undefined ? ', its keyField' : ''}): name the column that holds the person's name ("name")` });
    if (name !== undefined && name === entry.email) out.push({ path: at('name'), message: `"${entry.table}" is named by its address ("${name}"${entry.name === undefined ? ', its keyField' : ''}): name the column that holds the person's name ("name"), a formula column when the name is kept in parts` });
    if (entry.company !== undefined) {
      const link = col(entry.table, entry.company, ['fk'], at('company'), 'a link to the company');
      const target = link?.references === undefined ? undefined : (m.people ?? []).find((other) => other.table === link.references);
      if (target !== undefined && target.kind !== 'companies') out.push({ path: at('company'), message: `"${entry.table}.${entry.company}" links to "${target.table}", which is declared as people, not companies` });
    }
    if (entry.language !== undefined) col(entry.table, entry.language, ['text'], at('language'), 'a text column (a language)');
    if (typeof entry.firstName === 'object') col(entry.table, entry.firstName.column, ['text'], at('firstName', 'column'), 'a text column');
    else if (entry.firstName === FIRST_WORD_OF_NAME && name === undefined) out.push({ path: at('firstName'), message: 'a first name read from the name needs a name column' });

    // What is read only to mail a person: with no address, it says nothing.
    for (const key of ['consent', 'customer', 'optOutMark', 'carry'] as const) {
      if (entry[key] !== undefined && entry.email === undefined) out.push({ path: at(key), message: `"${key}" is read to mail the table's people, and this entry names no address ("email")` });
    }
    if (entry.consent !== undefined) col(entry.table, entry.consent.column, ['bool'], at('consent', 'column'), 'a bool (a yes or no)');
    if (entry.customer !== undefined) col(entry.table, entry.customer, ['bool', ...NUMBERS], at('customer'), 'a bool or a number');
    /** A mark: a moment no writer gives (a strict stamp). */
    const markAt = (table: string, ref: string, path: (string | number)[]) => {
      const mark = col(table, ref, ['timestamptz'], path, 'a moment (timestamptz)');
      if (mark !== undefined && mark.type === 'timestamptz' && mark.rules?.stamp?.strict !== true) {
        out.push({ path, message: `"${table}.${ref}" is set by the screen that shows the opt-out line, never by hand: make it a strict stamp (rules.stamp.strict)` });
      }
    };
    const markColumn = optOutMarkColumn(entry);
    if (markColumn !== undefined) {
      const path = typeof entry.optOutMark === 'object' ? at('optOutMark', 'column') : at('optOutMark');
      markAt(entry.table, markColumn, path);
      const from = typeof entry.optOutMark === 'object' ? entry.optOutMark.carryFrom : undefined;
      if (from !== undefined) {
        if (from.table === entry.table) out.push({ path: at('optOutMark', 'carryFrom', 'table'), message: 'a mark is carried from the row a person is made from, on another table' });
        else if (index.table(from.table) === undefined) out.push({ path: at('optOutMark', 'carryFrom', 'table'), message: `"${from.table}" is not a table of this app` });
        else markAt(from.table, from.column, at('optOutMark', 'carryFrom', 'column'));
      }
    }

    (entry.carry ?? []).forEach((carry, k) => {
      const here = (...rest: (string | number)[]) => at('carry', k, ...rest);
      if ('stopList' in carry) {
        if (index.column(entry.table, carry.stopList.column) === undefined) out.push({ path: here('stopList', 'column'), message: `"${entry.table}" has no column "${carry.stopList.column}": a carried column stays declared for the release that carries it` });
        return;
      }
      const from = carry.consent;
      if (entry.consent === undefined) {
        out.push({ path: here('consent'), message: 'an answer is carried into the consent column: declare it ("consent")' });
        return;
      }
      if (index.table(from.from) === undefined) {
        out.push({ path: here('consent', 'from'), message: `"${from.from}" is not a table of this app` });
        return;
      }
      const via = col(from.from, from.via, ['fk'], here('consent', 'via'), `a link to "${entry.table}"`);
      if (via?.type === 'fk' && via.references !== entry.table) out.push({ path: here('consent', 'via'), message: `"${from.from}.${from.via}" links to "${via.references ?? ''}", not to "${entry.table}"` });
      col(from.from, from.column, ['bool'], here('consent', 'column'), 'a bool (a yes or no)');
      col(from.from, from.latest, ['date', 'timestamptz', ...NUMBERS], here('consent', 'latest'), 'a date, a moment or a number (what makes an answer the newest)');
    });

    const seen = new Set<string>();
    /** The tables of the app that reach the person: their own, and each copy table of the entry's own. */
    const reaching = new Set([entry.table, ...(entry.copies ?? []).filter((copy) => !isAddOnCopy(copy)).map((copy) => copy.table)]);
    (entry.copies ?? []).forEach((copy, c) => {
      const here = (...rest: (string | number)[]) => at('copies', c, ...rest);
      if (isAddOnCopy(copy)) {
        const id = `${copy.addOn}:${copy.table}.${copy.column}${copy.from === undefined ? '' : `<${copy.from.join('<')}`}`;
        if (seen.has(id)) out.push({ path: here('column'), message: `"${copy.table}.${copy.column}" of "${copy.addOn}" is listed twice` });
        seen.add(id);
        if (!(m.addOns?.requires ?? []).some((required) => required.key === copy.addOn)) {
          out.push({ path: here('addOn'), message: `a copy on "${copy.addOn}"'s table is kept only of an add-on the app requires (addOns.requires)` });
        }
        // What the add-on's table holds is the add-on's to declare: only the app's side of the link is checked here.
        const path = LINK_PATH.exec(copy.via);
        // A path that is no `table.column` is the schema's to refuse.
        if (path === null) return;
        const [, lineTable, linkColumn] = path;
        if (index.table(lineTable!) === undefined) {
          out.push({ path: here('via'), message: `"${lineTable!}" is not a table of this app` });
          return;
        }
        const link = index.column(lineTable!, linkColumn!);
        const bound = link?.rules?.addOnLink;
        if (link === undefined) out.push({ path: here('via'), message: `"${lineTable!}" has no column "${linkColumn!}"` });
        // With `from`, the link names the table the copy's own links lead back to: the add-on's to have, checked where it is installed.
        else if (bound === undefined || bound.addOn !== copy.addOn || (copy.from === undefined && bound.table !== copy.table)) {
          out.push({ path: here('via'), message: `"${copy.via}" is not a link into "${copy.addOn}"'s table "${copy.table}" (rules.addOnLink)` });
        } else if (copy.from !== undefined && bound.table === copy.table) {
          out.push({ path: here('from'), message: `"${copy.via}" names "${copy.table}" itself, so its rows are reached without "from"` });
        }
        // The line reaches the person as the app's own copies do: it is one of their tables, or links to one.
        const lineColumns = m.requiredSchema.tables.find((table) => table.ref === lineTable)?.columns ?? [];
        if (!reaching.has(lineTable!) && !lineColumns.some((column) => column.type === 'fk' && column.references !== undefined && reaching.has(column.references))) {
          out.push({ path: here('via'), message: `"${lineTable!}" does not reach the person: it is not "${entry.table}" or one of this entry's copy tables, and links to none of them` });
        }
        return;
      }
      if (copy.table === entry.table) {
        out.push({ path: here('table'), message: `a copy is kept on another table: "${entry.table}.${copy.column}" is the person's own column` });
        return;
      }
      if (index.table(copy.table) === undefined) {
        out.push({ path: here('table'), message: `"${copy.table}" is not a table of this app` });
        return;
      }
      const id = `${copy.table}.${copy.column}`;
      if (seen.has(id)) out.push({ path: here('column'), message: `"${id}" is listed twice` });
      seen.add(id);
      // Details may be kept as JSON (a design's words); an address, a name or a number is text, which a search reads.
      col(copy.table, copy.column, copy.holds === 'details' ? ['text', 'json'] : ['text'], here('column'), copy.holds === 'details' ? 'a text or json column (their details)' : `a text column (${copy.holds === 'email' ? 'an address' : copy.holds === 'phone' ? 'a phone number' : 'a name'})`);
      const chain = copyChain(copy);
      if (chain !== null) {
        // Parent by parent: each a link of the table reached so far, the last to the person, and no table passed twice.
        let at = copy.table;
        const passed = new Set([copy.table]);
        for (const [k, column] of chain.entries()) {
          const last = k === chain.length - 1;
          const link = col(at, column, ['fk'], here('via', k), last ? `a link to "${entry.table}"` : 'a link to the row it belongs to');
          if (link?.type !== 'fk' || link.references === undefined) break;
          const to = link.references;
          if (last) {
            if (to !== entry.table) out.push({ path: here('via', k), message: `"${at}.${column}" links to "${to}", not to "${entry.table}": the last link of "via" leads to the person` });
            break;
          }
          if (to === entry.table) {
            out.push({ path: here('via', k), message: `"${at}.${column}" links to "${entry.table}" already: end "via" there, or the chain reaches the rows of the person that one names` });
            break;
          }
          if (passed.has(to)) {
            out.push({ path: here('via', k), message: `"${at}.${column}" leads back to "${to}": a chain passes each table once` });
            break;
          }
          passed.add(to);
          at = to;
        }
      } else if (copy.via !== undefined) {
        const via = copy.via as string;
        const link = col(copy.table, via, ['fk'], here('via'), `a link to "${entry.table}"`);
        if (link?.type === 'fk' && link.references !== entry.table) out.push({ path: here('via'), message: `"${copy.table}.${via}" links to "${link.references ?? ''}", not to "${entry.table}"` });
      }
    });

    // A company's details: text with a width each (a found value is cut to it), a country of exactly 2, an owner who is staff.
    if (entry.lead !== undefined) {
      const mapped = new Map<string, string>();
      const once = (column: string, path: (string | number)[], what: string) => {
        const other = mapped.get(column);
        if (other !== undefined) out.push({ path, message: `"${entry.table}.${column}" holds the ${other} already: each detail goes in a column of its own` });
        mapped.set(column, what);
      };
      for (const { column, path } of leadTextColumns(entry.lead)) {
        const here = at('lead', ...path);
        const what = path.join('.');
        once(column, here, what);
        const found = col(entry.table, column, ['text'], here, 'a text column');
        if (found === undefined || found.type !== 'text') continue;
        if (what === 'address.country') {
          if (found.maxLength !== 2) out.push({ path: here, message: `"${entry.table}.${column}" holds a country as its two-letter code (ISO 3166-1 alpha-2): make it exactly 2 wide (maxLength 2)` });
        } else if (found.maxLength === undefined) {
          out.push({ path: here, message: `"${entry.table}.${column}" takes what a source found, cut to its width: give it a maxLength` });
        }
      }
      if (entry.lead.owner !== undefined) {
        const here = at('lead', 'owner');
        once(entry.lead.owner, here, 'owner');
        const owner = col(entry.table, entry.lead.owner, ['text'], here, 'a column that holds a staff member');
        if (owner?.type === 'text' && owner.rules?.staff !== true) out.push({ path: here, message: `"${entry.table}.${entry.lead.owner}" is set to the staff member who adds a company: make it a column that holds a staff member (rules.staff)` });
      }
    }

    // The same table's address, said three times, is one address.
    const recipient = m.outbox?.recipient;
    if (recipient?.email !== undefined && recipient.table === entry.table && entry.email !== recipient.email) {
      out.push({ path: at('email'), message: `the outbox writes to "${entry.table}.${recipient.email}" (outbox.recipient.email), so the people of "${entry.table}" have that address: name it here` });
    }
    (m.publicAccess ?? []).forEach((access, a) => {
      const claimed = (access.claim as { email?: unknown } | undefined)?.email;
      if (access.table !== entry.table || typeof claimed !== 'string' || claimed === entry.email) return;
      out.push({ path: at('email'), message: `publicAccess ${String(a)} signs "${entry.table}" in by "${claimed}" (claim.email), so the people of "${entry.table}" have that address: name it here` });
    });
  });
  return out;
}

/**
 * Everything wrong with a public entry's consent tick: an entry that writes
 * nothing, a column that is no bool the entry writes, and a tick kept for no
 * person of the app's `people`. The person is the one the entry finds by
 * address (`identity`), the claimed person whose rows it writes
 * (`claimedBy`), or the row itself on a people table's own entry.
 */
export function publicConsentIssues<C extends PeopleColumn>(
  m: {
    people?: People | undefined;
    publicAccess?: readonly { table: string; methods: readonly string[]; writable?: readonly string[] | undefined; consent?: PublicConsent | undefined; identity?: { table: string } | undefined; claimedBy?: { table: string } | undefined }[] | undefined;
  },
  index: TableIndex<C>,
): ReferenceIssue[] {
  const out: ReferenceIssue[] = [];
  (m.publicAccess ?? []).forEach((entry, e) => {
    const consent = entry.consent;
    if (consent === undefined) return;
    const at = (...rest: (string | number)[]) => ['publicAccess', e, 'consent', ...rest];
    if (!entry.methods.includes('POST') && !entry.methods.includes('PATCH')) out.push({ path: at(), message: 'a tick is given on a create or a change: this entry writes nothing' });
    const column = index.column(entry.table, consent.column);
    if (column === undefined) out.push({ path: at('column'), message: `"${entry.table}" has no column "${consent.column}"` });
    else if (column.type !== 'bool') out.push({ path: at('column'), message: `"${entry.table}.${consent.column}" is not a bool (a tick)` });
    else if (!(entry.writable ?? []).includes(consent.column)) out.push({ path: at('column'), message: `"${entry.table}.${consent.column}" is not writable through this entry, so no tick reaches it` });
    const person = entry.identity?.table ?? entry.claimedBy?.table ?? entry.table;
    // A box that says no is not the yes column that mirrors the purpose: ticked, that column would read yes.
    if (consent.means === 'no' && entry.table === person && (m.people ?? []).some((declared) => declared.table === person && declared.consent?.column === consent.column)) {
      out.push({ path: at('column'), message: `"${entry.table}.${consent.column}" says yes to "${consent.purpose}" for this person, so it cannot also be a box that says no: give the box a column of its own` });
    }
    const declared = (m.people ?? []).find((one) => one.table === person && one.kind === 'people');
    if (declared === undefined) {
      out.push({ path: at(), message: `a tick is kept for a person: "${person}" is not one of the app's people tables (people), and the entry finds no other (identity, claimedBy)` });
    }
    if (consent.confirm !== undefined) {
      // Confirmed by a click in a mail: only a yes, and only for a person with an address to mail.
      if (consent.means === 'no') out.push({ path: at('confirm'), message: 'a box that says no is never confirmed: a no can only stop mail' });
      else if (declared !== undefined && declared.email === undefined) out.push({ path: at('confirm'), message: `the confirmation is mailed to the person: "${person}" names no address ("email" in people)` });
    }
  });
  return out;
}
