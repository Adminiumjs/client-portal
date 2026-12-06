/*
 * VENDORED VERBATIM from packages/manifest/src/leave-shape.ts.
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
 * The fixed shape of an app's leave tables: their short names in the `leave`
 * word, the columns the engine reads and writes, the states of a request, and
 * the columns only the engine decides.
 *
 * IMPORTS NOTHING. The validator's sync copies this file flat into every app,
 * and the pure core under `./leave/` reads it from there too.
 */

/** The first Adminium that reads the leave words. The release round sets the real version here, in this one edit. */
export const LEAVE_MIN = '0.3.80';

/** The first Adminium that reads the leave word's absence-by-team switch, which came a release after the word. */
export const LEAVE_TEAM_MIN = '0.3.81';

/** The app's own tables the leave rules read: people, their terms, the calendar and the policies. */
export const LEAVE_SETUP_KEYS = ['people', 'employment', 'terms', 'patterns', 'patternDays', 'positions', 'locations', 'days', 'years', 'groups', 'types', 'policies', 'blocked', 'limits', 'sick', 'notes'] as const;

/** The tables only Adminium writes. */
export const LEAVE_KEPT_KEYS = ['leaveDays', 'charges', 'lots', 'entries', 'balances', 'events', 'notices', 'covers', 'runs', 'runLines', 'expiry'] as const;

/** Every table the `leave` word names. */
export const LEAVE_TABLE_KEYS = [...LEAVE_SETUP_KEYS, ...LEAVE_KEPT_KEYS] as const;

export type LeaveSetupKey = (typeof LEAVE_SETUP_KEYS)[number];
export type LeaveKeptKey = (typeof LEAVE_KEPT_KEYS)[number];
export type LeaveTableKey = (typeof LEAVE_TABLE_KEYS)[number];

/** What kind of value a fixed column holds. */
export type LeaveColumnKind = 'key' | 'staff' | 'day' | 'int' | 'flag' | 'word' | 'text' | 'time' | 'json';

/** The manifest column types each kind may be declared as. */
export const LEAVE_KIND_TYPES: Readonly<Record<LeaveColumnKind, readonly string[]>> = {
  key: ['id', 'int', 'bigint', 'uuid', 'text', 'fk'],
  staff: ['text'],
  day: ['date'],
  int: ['int', 'bigint'],
  flag: ['int', 'bool'],
  word: ['text', 'enum'],
  text: ['text'],
  time: ['timestamptz'],
  json: ['json', 'text'],
};

/** The columns of the request table, which carries the word. */
export const LEAVE_REQUEST_COLUMNS = {
  id: 'key',
  employee_id: 'key',
  person_user_id: 'staff',
  leave_type_id: 'key',
  first_day: 'day',
  last_day: 'day',
  first_part: 'word',
  last_part: 'word',
  status: 'word',
  step: 'int',
  units: 'int',
  units_frozen: 'int',
  client_key: 'text',
  proposal_first_day: 'day',
  proposal_last_day: 'day',
  proposal_first_part: 'word',
  proposal_last_part: 'word',
  asked_at: 'time',
  updated_at: 'time',
} as const satisfies Readonly<Record<string, LeaveColumnKind>>;

/** The columns of each kept table. */
export const LEAVE_COLUMNS = {
  leaveDays: { id: 'key', request_id: 'key', employee_id: 'key', person_user_id: 'staff', leave_type_id: 'key', day: 'day', part: 'word', units: 'int', live: 'flag', state: 'word', returned_at: 'time', kind: 'word' },
  charges: { id: 'key', day_id: 'key', lot_id: 'key', person_user_id: 'staff', units: 'int' },
  lots: {
    id: 'key',
    employee_id: 'key',
    person_user_id: 'staff',
    leave_type_id: 'key',
    balance_id: 'key',
    tier: 'word',
    source_year: 'int',
    usable_from: 'day',
    expires_on: 'day',
    state: 'word',
    amount: 'int',
    used: 'int',
    moved: 'int',
    left: 'int',
    earn: 'json',
    post_key: 'text',
  },
  entries: { id: 'key', lot_id: 'key', employee_id: 'key', person_user_id: 'staff', kind: 'word', in_units: 'int', out_units: 'int', reason: 'text', run_line_id: 'key', post_key: 'text', at: 'time' },
  balances: { id: 'key', employee_id: 'key', person_user_id: 'staff', leave_type_id: 'key', year: 'int', granted: 'int', carried: 'int', lapsed: 'int', pending: 'int', left: 'int' },
  events: { id: 'key', request_id: 'key', person_user_id: 'staff', kind: 'word', by_user_id: 'text', as_role: 'word', from_state: 'word', to_state: 'word', data: 'json', at: 'time' },
  notices: { id: 'key', employee_id: 'key', person_user_id: 'staff', kind: 'word', request_id: 'key', step: 'int', reason: 'word', post_key: 'text', outbox_id: 'key', read_at: 'time', at: 'time' },
  covers: { id: 'key', for_user_id: 'staff', cover_user_id: 'staff', from_day: 'day', to_day: 'day' },
  runs: { id: 'key', kind: 'word', year: 'int', state: 'word', policy_version: 'key', made_by: 'text', at: 'time' },
  runLines: { id: 'key', run_id: 'key', employee_id: 'key', leave_type_id: 'key', hash: 'text', outcome: 'word', figures: 'json', applied_at: 'time', undone_at: 'time', error: 'text' },
  expiry: {
    id: 'key',
    employee_id: 'key',
    person_user_id: 'staff',
    leave_type_id: 'key',
    source_year: 'int',
    kind: 'word',
    generation: 'int',
    at_risk: 'int',
    carry_units: 'int',
    carry_until: 'day',
    text: 'text',
    language: 'word',
    outbox_id: 'key',
    seen_at: 'time',
    sent_at: 'time',
    post_key: 'text',
  },
} as const satisfies Readonly<Record<LeaveKeptKey, Readonly<Record<string, LeaveColumnKind>>>>;

/**
 * The columns the engine reads of the app's own tables. An app may add more;
 * these it must have, under these names. A key is whatever the app's key is.
 */
export const LEAVE_SETUP_COLUMNS = {
  people: { id: 'key', name: 'text', preferred_name: 'text', user_id: 'staff', manager_id: 'key', manager_since: 'day', left_on: 'day', position_id: 'key', location_id: 'key', listed: 'flag' },
  employment: { employee_id: 'key', start_date: 'day', status: 'word' },
  terms: { employee_id: 'key', valid_from: 'day', valid_to: 'day', pattern_id: 'key', share: 'int' },
  patterns: { id: 'key', weeks: 'int' },
  patternDays: { pattern_id: 'key', week: 'int', weekday: 'word', hours: 'int' },
  positions: { id: 'key', department_id: 'key' },
  locations: { id: 'key', time_zone: 'text', policy_group_id: 'key' },
  days: { location_id: 'key', day: 'day', name: 'text', kind: 'word' },
  years: { location_id: 'key', year: 'int', confirmed_at: 'time' },
  /** `preset`: `england-wales`, `germany`, `us`, `france`, `denmark` or `czechia`. `days_per_year`: the policy's figure on five days a week; empty means HR has not confirmed the default. */
  groups: { id: 'key', preset: 'word', days_per_year: 'int' },
  /** `code`: `annual`, `sick`, `parental`, `unpaid`, `toil`. `kind`: `balance` or `tracked`. `visibility`: `as booked` or `discreet`. */
  types: { id: 'key', code: 'word', kind: 'word', visibility: 'word', needs_approval: 'flag' },
  policies: { id: 'key', policy_group_id: 'key', version: 'int', valid_from: 'day', threshold_days: 'int', min_notice_days: 'int', grace_days: 'int', wait_days: 'int' },
  /** An empty `department_id` is the whole company. */
  blocked: { id: 'key', department_id: 'key', first_day: 'day', last_day: 'day', reason: 'text' },
  limits: { id: 'key', department_id: 'key', first_day: 'day', last_day: 'day', places: 'int', requests_close_on: 'day' },
  /** HR's alone: a certificate, a follow-up and any note about a sickness are kept here and nowhere else. */
  sick: { id: 'key', request_id: 'key', employee_id: 'key', certificate_on: 'day', follow_up_on: 'day', note: 'text' },
  notes: { id: 'key', request_id: 'key', body: 'text' },
} as const satisfies Readonly<Record<LeaveSetupKey, Readonly<Record<string, LeaveColumnKind>>>>;

/** The sets of columns a kept table holds unique, beside the single `post_key` columns below. */
export const LEAVE_UNIQUE_SETS: Readonly<Partial<Record<LeaveKeptKey, readonly (readonly string[])[]>>> = {
  leaveDays: [['employee_id', 'day', 'part', 'live']],
  charges: [['day_id', 'lot_id']],
  balances: [['employee_id', 'leave_type_id', 'year']],
};

/** The kept tables whose rows are posted once, by a key built from what they are. */
export const LEAVE_POST_KEYED: readonly LeaveKeptKey[] = ['lots', 'entries', 'notices', 'expiry'];

/** The kept tables with no person of their own: a run belongs to the company. */
export const LEAVE_NO_PERSON: readonly LeaveKeptKey[] = ['runs', 'runLines'];

/** The states of a request. A change is `proposal_*` on an approved row, never a state. */
export const LEAVE_STATES = ['pending', 'approved', 'declined', 'cancelled', 'withdrawn', 'reported', 'recorded', 'closed'] as const;
export type LeaveState = (typeof LEAVE_STATES)[number];

/** The state a request starts in when nothing else is decided. */
export const LEAVE_INITIAL: LeaveState = 'pending';

/** The states a request may be made in, each decided by the engine and never by a writer. */
export const LEAVE_STARTS: readonly LeaveState[] = ['approved', 'reported', 'recorded'];

/**
 * The moves between them:
 *  - waiting: decided, cancelled by the person, or closed when they leave;
 *  - approved: withdrawn by whoever approved it or HR, cancelled through a
 *    decided change, or closed by the leaving run;
 *  - a sick report: ended, or withdrawn as a mistake;
 *  - a recorded past absence: withdrawn as a mistake.
 */
export const LEAVE_MOVES: Readonly<Record<LeaveState, readonly LeaveState[]>> = {
  pending: ['approved', 'declined', 'cancelled', 'closed'],
  approved: ['withdrawn', 'cancelled', 'closed'],
  reported: ['closed', 'withdrawn'],
  recorded: ['withdrawn'],
  declined: [],
  cancelled: [],
  withdrawn: [],
  closed: [],
};

/** The kinds of leave blocked days and limits apply to. Never parental leave or sickness. */
export const LEAVE_LIMITED_CODES: readonly string[] = ['annual', 'toil', 'unpaid'];

/** The columns of a request only the engine decides: anything a client sends for them is dropped. */
export const LEAVE_DECIDED = ['status', 'step', 'units', 'units_frozen', 'person_user_id', 'proposal_first_day', 'proposal_last_day', 'proposal_first_part', 'proposal_last_part', 'asked_at'] as const;
