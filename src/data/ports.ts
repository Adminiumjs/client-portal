/**
 * The doors the screens read and write through, as contracts.
 *
 *   DeskReads    what the studio's desk reads, as the signed-in staff member:
 *                the boot read set (`snapshot`), rows by key, a bounded query,
 *                a page of a list, the header's search. Live it is
 *                Adminium's data API (`adminiumSource.ts`); in the demo, the
 *                in-memory studio (`demo/world.ts`).
 *   DeskWrites   where the desk's writes go (`sink.ts`): create, patch,
 *                remove, a file upload, the share link's new code and the
 *                add-on's settings — every one an Adminium write.
 *   PortalPort   what the clients' side may do, through the portal's browser
 *                key and the signed-in client's session (`publicSource.ts`):
 *                the sign-in link, the client's own rows, and each narrow
 *                write the manifest opens (accept, sign, decline, a new price,
 *                a review, a note, the brief, "I've sent a payment").
 *
 * Nothing here computes a figure. Totals, paid, balance, numbers, states and
 * stamps are the server's, read back after every write.
 */
import type { LegalTexts } from "./legal.ts";
import type { ListCondition } from "./snapshotPort.ts";
import type {
  BriefQuestion,
  Client,
  Day,
  Deliverable,
  Enquiry,
  Id,
  Instant,
  Invoice,
  Message,
  Milestone,
  Person,
  Project,
  Proposal,
  Rate,
  Settings,
  TableRef,
  Tables,
  TermsVersion,
} from "./types.ts";

export type { ListCondition } from "./snapshotPort.ts";

// ── the desk ────────────────────────────────────────────────────────────────

/**
 * Everything the desk opens with, and nothing more: the studio's set-up, the
 * open work, and the clients any of it names. Every other row pages from the
 * server when a screen asks for it.
 */
export interface DeskSnapshot {
  /** The studio's calendar day the snapshot is of. */
  today: Day;
  settings: Settings | null;
  people: Person[];
  rates: Rate[];
  /** Every terms version (a studio has a handful). */
  termsVersions: TermsVersion[];
  briefQuestions: BriefQuestion[];
  /** Drafts and sent proposals, and every proposal decided in the last 90 days. */
  proposals: Proposal[];
  /** Drafts, and sent invoices with a balance. */
  invoices: Invoice[];
  /** Active and paused projects. */
  projects: Project[];
  /** The milestones of those projects. */
  milestones: Milestone[];
  /** The deliverables of those projects. */
  deliverables: Deliverable[];
  /** New and parked enquiries. */
  enquiries: Enquiry[];
  /** Messages held for the studio's approval (the chase rungs among them). */
  messages: Message[];
  /** Every client a row above names. */
  clients: Client[];
}

export interface PageQuery {
  where?: ListCondition;
  /** `column.desc,column2.asc`, at most three keys. */
  order?: string;
  limit: number;
  offset: number;
  /** Also count every match (a second query on the server): asked for, never assumed. */
  count?: boolean;
}

export interface Page<T> {
  rows: T[];
  /** Every match, when a count was asked for; null otherwise. */
  total: number | null;
}

/** One result of the header's search. */
export interface SearchHit {
  table: "proposals" | "invoices" | "projects" | "clients";
  id: Id;
  /** The document or project number, or the client's company. */
  label: string;
  title: string;
  /** The client's company, when the hit is a document or a project. */
  client: string | null;
}

/** A document the Invoices & Receipts add-on draws for one of the app's rows. */
export type DocumentKind = "quote" | "invoice" | "receipt" | "statement";

/** A statement's period: everything, this year, or the last twelve months. */
export type StatementPeriod = "all" | "year" | "12m";

/**
 * Where one of the add-on's documents is: the HTML copy made for printing,
 * and the PDF where one was drawn (null where none was: the demo's copies are
 * HTML only).
 */
export interface DocumentLink {
  printUrl: string;
  contentUrl: string | null;
}

/** An add-on's stored settings, and the keys it declares (a secret one never comes back). */
export interface AddOnSettings {
  values: Record<string, unknown>;
  declared: string[];
}

export interface DeskReads {
  /** The boot read set, bounded (see `DeskSnapshot`). */
  snapshot(today: Day, zone: string): Promise<DeskSnapshot>;
  /**
   * Any table's rows by key, as they stand now — what a live update and a
   * detail screen read. A key missing from the answer is a row that is gone
   * (or no longer readable by this person).
   */
  rows<R extends TableRef>(ref: R, ids: readonly Id[]): Promise<Tables[R][]>;
  /**
   * Every row a condition matches, up to `limit` (bounded; paged underneath).
   * Adminium refuses an `in` list of more than 200 values, and so does the
   * demo's world; the desk's `setDeskReads` asks a longer one in pieces.
   */
  where<R extends TableRef>(ref: R, where: ListCondition, order?: string, limit?: number): Promise<Tables[R][]>;
  /** One page of a list, for the screens that list more than the open work. */
  page<R extends TableRef>(ref: R, query: PageQuery): Promise<Page<Tables[R]>>;
  /** The header's search: proposals, invoices and projects by number or title, clients by name. */
  search(text: string, limit: number): Promise<SearchHit[]>;
  /**
   * One of the add-on's documents for a row the desk can read: a quote
   * (`proposals`), an invoice (`invoices`), a receipt (`payments`) or a
   * statement (`clients`, over a period). Adminium draws it; the demo opens
   * the copy the add-on drew at build time. Null — or no method at all —
   * when nothing was drawn for the row: the printed copy then draws the
   * document itself from the stored rows.
   */
  documentUrl?(kind: DocumentKind, ref: TableRef, id: Id, locale: string, period?: StatementPeriod): Promise<DocumentLink | null>;
}

export type RowValues = Record<string, unknown>;

export interface DeskWrites {
  insert<R extends TableRef>(ref: R, values: RowValues): Promise<Tables[R]>;
  update<R extends TableRef>(ref: R, id: Id, patch: RowValues): Promise<Tables[R]>;
  remove(ref: TableRef, id: Id): Promise<void>;
  /**
   * Upload a file for a row's file column (a deliverable version, a handover
   * file): the value to write into that column comes back.
   */
  upload(ref: TableRef, column: string, file: Blob, filename: string): Promise<string>;
  /** A fresh server-made code for a code column (the handover's share link). */
  regenerateCode<R extends TableRef>(ref: R, id: Id, column: string): Promise<Tables[R]>;
  /** The Invoices & Receipts add-on's settings (a studio manager's). */
  saveAddOnSettings(addOnKey: string, values: Record<string, unknown>): Promise<Record<string, unknown>>;
  /**
   * An add-on's stored settings and the keys it declares; null when it is not
   * installed. Any signed-in staff member may read them (no secret is in
   * them): the desk's composer, chasing and printed copy read the defaults,
   * the Settings card edits them. Absent where nothing keeps them (the demo,
   * until its world does).
   */
  addOnSettings?(addOnKey: string): Promise<AddOnSettings | null>;
  /**
   * One of Adminium's email templates as it stands (the operator may have
   * edited it in Email Templates), by its key and Adminium's locale id
   * (`en_US`); null when there is none. Any signed-in staff member may read
   * one. Absent where no Adminium keeps them (the demo).
   */
  emailTemplate?(key: string, locale: string): Promise<EmailTemplateDoc | null>;
  /**
   * Send an email document once, as a test, through Adminium's Email
   * Templates test send (a person who manages Adminium's settings). The desk
   * only ever passes the studio's own address and a document with no live
   * link in it. Absent where nothing sends email (the demo).
   */
  testEmail?(templateId: string, to: readonly string[], document: EmailDocument): Promise<{ queued: number }>;
  /**
   * The Adminium system actions the signed-in person holds (`settings.manage`
   * for a test send and Email Templates …), as Adminium's bootstrap lists them
   * for anyone signed in. Absent where no Adminium says (the demo).
   */
  systemActions?(): Promise<string[]>;
  /**
   * The studio's own skin package the clients' pages wear, as their served
   * `surface-config.json` hands it (read at `clientsBase`, the clients' mount
   * beside this desk): its name, and whether the server's admin chose it for
   * every install (`set: "server"`, Studio's every-install switch). Null when
   * none is worn or the config can't be read. Absent where no Adminium serves
   * one (the demo).
   */
  skinPackage?(clientsBase: string): Promise<SkinPackage | null>;
  /**
   * An invoice's pay link, to copy: the one a client already holds while it
   * works (never retired by copying it again), else a new one. Making one
   * needs the invoice's update grant, as on Adminium's own payment panel.
   * Absent where no Adminium makes pay links (the demo).
   */
  payLink?(invoiceId: Id): Promise<{ url: string; expiresAt: number }>;
}

/** A skin package worn over the clients' pages: its name, and whether the server's admin chose it for every portal. */
export interface SkinPackage {
  name: string;
  server: boolean;
}

/** An email as Adminium's templates keep it: a subject, a preheader, its blocks and a footer. */
export interface EmailDocument {
  subject: string;
  preheader: string;
  blocks: { id: string; block: string; data: Record<string, unknown> }[];
  footer: string;
}

/** A stored email template: its id (for a test send), its name, and its document. */
export interface EmailTemplateDoc extends EmailDocument {
  id: string;
  name: string;
}

// ── the clients' side ───────────────────────────────────────────────────────

/**
 * A refusal the clients' pages turn into words: the server's own code
 * (`LINK_EXPIRED`, `PUBLIC_WRITE_REFUSED`, `PUBLIC_RATE_LIMITED` …) and what
 * it named.
 */
export class PortError extends Error {
  readonly code: string;
  readonly status: number;
  readonly params: Record<string, unknown>;
  constructor(code: string, message: string, status = 0, params: Record<string, unknown> = {}) {
    super(message);
    this.name = "PortError";
    this.code = code;
    this.status = status;
    this.params = params;
  }
}

/** What anyone may read about the studio, before signing in. */
export interface PublicStudio {
  settings: Pick<Settings, "name" | "mark" | "reply_to" | "phone" | "website" | "tagline" | "accent" | "accent_dark" | "address" | "sells_eu" | "eu_on" | "look"> | null;
  people: Pick<Person, "name" | "role_label" | "initials" | "position">[];
  briefQuestions: Pick<BriefQuestion, "key" | "question" | "hint" | "kind" | "position">[];
  /** The studio's legal texts, kept by Adminium for this install; none on an install that keeps none. */
  legal: LegalTexts;
}

/** A private file, as the clients' side receives it: its bytes, its name, and whether a page may draw it. */
export interface PrivateFile {
  blob: Blob;
  filename: string | null;
  /** An image or a PDF the page may draw; anything else is a download. */
  inline: boolean;
}

/** Who is signed in on the clients' side. */
export interface Me {
  company: string;
  contact_name: string;
}

export type CodeResult = { ok: true } | { ok: false; triesLeft: number | null };

/** A client's answer to "I've sent a payment". */
export interface SentPayment {
  on: Day;
  /** Optional, display only — never enters a total. */
  amount: string | null;
  note: string | null;
}

/** A client's note on a deliverable (with a pin when it is on the artwork). */
export interface ClientNote {
  deliverable_id: Id;
  version_id: Id | null;
  body: string;
  pin_x: string | null;
  pin_y: string | null;
}


/**
 * An enquiry from the studio's website: what a stranger may write. Adminium
 * makes it a new enquiry from the web, numbers it, stamps when it came, and
 * asks the human check first (the public client solves it).
 */
export interface EnquiryForm {
  name: string;
  email: string;
  /** What they wrote. */
  body: string;
  business?: string | null;
  trade?: string | null;
  budget?: string | null;
  start_when?: string | null;
}

/** What a client types to cancel a contract (the legal kit's fields; `which` only when cancelling part). */
export interface WithdrawalForm {
  name: string;
  order_ref: string;
  scope: "all" | "some";
  which: string | null;
  email: string;
  language: string;
}

/** What "Cancel a contract" hears back: the declaration's reference and when Adminium received it. */
export interface WithdrawalReceipt {
  number: string | null;
  received_at: Instant | null;
}

/** What the enquiry form hears back: when it arrived, and nothing else. */
export interface EnquiryReceipt {
  received_at: Instant | null;
}

/** The shared handover page, read through its share link. */
export interface HandoverView {
  studio: Pick<Settings, "name" | "mark" | "website"> | null;
  project: Pick<Project, "id" | "number" | "name" | "done_on" | "handover_notes" | "share_expires_on">;
  fonts: Tables["project_fonts"][];
  files: Tables["handover_files"][];
  deliverables: Tables["deliverables"][];
  versions: Tables["deliverable_versions"][];
  /**
   * A stored file of this handover — an approved version's or one of the
   * studio's handover files — fetched through the share link's own session.
   * Absent where the page cannot fetch one: the file is then listed, not linked.
   */
  file?(ref: "deliverable_versions" | "handover_files", id: Id, column: "file"): Promise<PrivateFile>;
}

/**
 * How an invoice's newest online payment stands, as Adminium says it: `none`
 * (none was started), `open` (a checkout is open and the service has not said
 * yet), `confirming` (the bank is confirming it; some ways take days), `paid`
 * (the money arrived; the invoice says so once it is recorded), `failed` (it
 * did not finish; nothing was taken) or `expired` (the time to pay on the
 * service's page ran out; nothing was taken).
 */
export type PayState = "none" | "open" | "confirming" | "paid" | "failed" | "expired";

/** Whether a client may pay online now, and whether it is a rehearsal (`test`). */
export interface PayOnline {
  online: boolean;
  test: boolean;
  /** The demo's stand-in takes the payment itself: no pay page opens, and no money moves. */
  standIn?: boolean;
}

export interface PortalPort {
  /** The studio's clock: every day the pages show is on it. */
  timeZone(): string;
  /** The studio's currency, when the scope serves money. */
  currency(): string | null;

  // the session
  /** Whether a signed-in session is held. */
  signedIn(): boolean;
  /** Ask for a sign-in link. Answers the same for any address (202). */
  requestLink(email: string, language: string): Promise<void>;
  /** The first name a link is for, or null for a used or expired link. Spends nothing. */
  peekLink(token: string): Promise<{ firstName: string } | null>;
  /** Spend the link: a signed-in session. A used or expired one throws `LINK_EXPIRED`. */
  verifyLink(token: string): Promise<void>;
  /** The six-digit code from the same email, on another device. */
  verifyCode(email: string, code: string): Promise<CodeResult>;
  /** "Email me a new link" from a used or expired link: to that link's own address (and in its language). */
  resendFromLink(token: string, language: string): Promise<void>;
  signOut(): Promise<void>;

  // reads
  studio(): Promise<PublicStudio>;
  /**
   * "Cancel a contract": the declaration as typed, behind the human check; Adminium answers alike whether a proposal of
   * that number exists or not, with its reference and when it came in.
   */
  withdraw?(values: WithdrawalForm): Promise<WithdrawalReceipt>;
  me(): Promise<Me>;
  /** The signed-in client's own rows of a table, as the manifest scopes them. */
  list<R extends TableRef>(ref: R, where?: ListCondition, order?: string, limit?: number): Promise<Tables[R][]>;
  /**
   * A link to one of the add-on's documents for a row the client may see. A
   * statement is over the client themselves, for a period (all by default).
   */
  documentUrl(kind: DocumentKind, ref: TableRef, id: Id, locale: string, period?: StatementPeriod): Promise<string>;
  /**
   * The studio's payment instructions, served to a signed-in (verified)
   * client only; null when there are none or this server cannot say.
   */
  paymentInstructions?(): Promise<string | null>;
  /**
   * Whether this client may pay an invoice online now: the studio's Adminium
   * takes payments, the app is switched on for them and the pay page can be
   * reached. `test` while someone who manages payments rehearses on this
   * address. Absent, or `online: false`: every page reads as it always has.
   */
  payOnline?(): Promise<PayOnline>;
  /**
   * Where this client pays one of their own invoices online now: the pay
   * page's address, for what the invoice still owes (never an amount the page
   * sends). Null where the demo's stand-in took the payment itself (`standIn`).
   */
  payInvoice?(invoiceId: Id): Promise<{ payUrl: string | null }>;
  /**
   * How the newest online payment of one of this client's invoices stands,
   * for the client who comes back from the pay page or opens the invoice
   * again: Adminium's one word (`PayState`), nothing else of it. Absent: the
   * page reads the invoice alone.
   */
  payState?(invoiceId: Id): Promise<PayState>;
  /**
   * A short-lived link to a file column's file (a deliverable version, a
   * handover file). The live client fetches files WITH the session instead
   * (`file`); this answers only where a plain link exists (the demo).
   */
  fileUrl(ref: TableRef, id: Id, column: string): string;
  /** A private file a row of this session names, fetched with the session. */
  file?(ref: TableRef, id: Id, column: string): Promise<PrivateFile>;

  // writes — each through its own narrow door
  /** Accept and sign; `earlyStart`: the client's express request to start inside the withdrawal period (sent only when made). */
  accept(proposalId: Id, signedName: string, earlyStart?: boolean): Promise<Tables["proposals"]>;
  sign(proposalId: Id, signedName: string): Promise<Tables["proposals"]>;
  decline(proposalId: Id, note: string | null): Promise<Tables["proposals"]>;
  askNewPrice(proposalId: Id): Promise<Tables["proposals"]>;
  review(deliverableId: Id, status: "approved" | "changes", note: string | null): Promise<Tables["deliverables"]>;
  addNote(note: ClientNote): Promise<Tables["deliverable_notes"]>;
  saveAnswer(briefId: Id, questionKey: string, answer: string, existing: Id | null): Promise<Tables["brief_answers"]>;
  sendBrief(briefId: Id): Promise<Tables["briefs"]>;
  sentPayment(invoiceId: Id, payment: SentPayment): Promise<Tables["invoices"]>;

  // the shared handover (its own key, by token)
  openHandover(token: string): Promise<HandoverView>;

  // anyone, from the studio's website
  /**
   * Send an enquiry. Needs no session; Adminium limits how many one address
   * and the key may send, and answers only when it arrived.
   */
  sendEnquiry(form: EnquiryForm): Promise<EnquiryReceipt>;
}
