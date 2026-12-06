/**
 * The clients' side, through the portal's browser key and the signed-in
 * client's session.
 *
 * Every door is a public endpoint the install made from the manifest's
 * `publicAccess`, and each is narrow on the server: the studio's name and
 * people before sign-in; after it, only the client's OWN proposals, projects,
 * invoices, payments and brief (never a list of clients); and one entry per
 * write — accept, sign, decline, ask for a new price, review a deliverable,
 * write a note, answer the brief and send it, say a payment was sent — and,
 * for anyone at all, the enquiry form (a create behind the human check). The
 * browser sends only what an entry lets it write; Adminium stamps the rest
 * (who signed, when, the fingerprint, how it was approved).
 *
 * The refs are found by what each endpoint DOES (which table, what it may
 * write), never by guessing the names an install gave them, so an extra
 * endpoint or a renamed table does not misroute a client's signature.
 *
 * ── The client this sits on ─────────────────────────────────────────────────
 *
 * `PortalClient` is the public client's shape (`@adminiumjs/public-client`
 * as Adminium's main has it). The sign-in LINK calls (`requestLink`,
 * `peekLink`, `openLink`, `verifyLinkCode`, `resendLink`), the share link
 * (`openShared`), a private file (`file`) and the add-on's settings for a
 * verified session (`addOnSettings`) must share the client's session, so they
 * are the client's own methods, not a fetch beside it. A client without one
 * (the 0.3.0 release on npm has none of them) answers `PUBLIC_CLIENT_TOO_OLD`
 * here rather than signing nobody in — except the payment instructions, which
 * simply read as "none" and the page says where else to find them, and paying
 * online (`payments`), which reads as not open, so the page shows the other
 * ways to pay exactly as before.
 */
import { leaveForHome } from "@adminiumjs/public-client/gate";
import { readLegal } from "./legal.ts";
import { listInBrowser } from "./listInBrowser.ts";
import { normalise, normaliseAll } from "./rows.ts";
import { realTables } from "./tableOfRef.ts";
import type { ListCondition } from "./snapshotPort.ts";
import {
  PortError,
  type ClientNote,
  type CodeResult,
  type DocumentKind,
  type EnquiryForm,
  type HandoverView,
  type Me,
  type PortalPort,
  type PrivateFile,
  type PayState,
  type PublicStudio,
  type SentPayment,
  type StatementPeriod,
  type WithdrawalForm,
  type WithdrawalReceipt,
} from "./ports.ts";
import type { Id, TableRef, Tables } from "./types.ts";

export interface PublicRefLike {
  actions: string[];
  expose: string[];
  writable: string[];
}

export interface PublicConfigLike {
  timezone: string;
  currency: string | null;
  claim?: { ref: string } | null;
  refs: Record<string, PublicRefLike>;
}

export interface PortalClient {
  config(): Promise<PublicConfigLike>;
  list<T>(ref: string, options?: { where?: ListCondition; order?: string; limit?: number }): Promise<{ data: T[] }>;
  create<T>(ref: string, values: Record<string, unknown>): Promise<T>;
  update<T>(ref: string, id: string, values: Record<string, unknown>): Promise<T>;
  signOut(): Promise<void>;
  isClaimed(): boolean;
  documents?: {
    render(input: { kind: string; ref: string; id: string | number; locale?: string; period?: StatementPeriod }): Promise<{ id: string }>;
    contentUrl(id: string): string;
  };
  /** A private file a row of this session names, fetched with the session. */
  file?(ref: string, id: string | number, column: string): Promise<PrivateFile>;
  /** Email a sign-in link (and a code); the same answer for every address. */
  requestLink?(input: { email: string; lang?: string }): Promise<{ sentTo: string }>;
  /** The first name a link greets; null for a used or expired link. Spends nothing. */
  peekLink?(token: string): Promise<string | null>;
  /** Use the link once: a verified session; false for a used or expired link. */
  openLink?(token: string): Promise<boolean>;
  /** The six-digit code from the same email, on another device. */
  verifyLinkCode?(input: { email: string; code: string }): Promise<{ ok: true } | { ok: false; triesLeft: number }>;
  /** "Email me a new link", to that link's own address. */
  resendLink?(token: string): Promise<void>;
  /** Open a row shared by link: a session on it, a code that opens nothing, or a stopped/expired link. */
  openShared?(token: string): Promise<"opened" | "unknown" | "closed">;
  /** An add-on's settings marked for a browser, for a VERIFIED session. */
  addOnSettings?(key: string): Promise<Record<string, unknown>>;
  /**
   * Paying online from the app's own page: whether the app takes payments
   * online now, the pay link of a row this session reads, and how that row's
   * newest online payment stands (Adminium 0.3.61). A client without it reads
   * as "not online", and the page as it always has.
   */
  payments?: {
    available(signal?: AbortSignal): Promise<{ online: boolean; test?: true }>;
    start(ref: string, id: string): Promise<{ payUrl: string }>;
    state(ref: string, id: string): Promise<{ state: PayState; test?: true }>;
  };
}

/** A refusal in the page's terms: the server's code and what it named. */
export function portError(error: unknown): PortError {
  if (error instanceof PortError) return error;
  const e = (error ?? {}) as { code?: unknown; status?: unknown; message?: unknown; params?: unknown };
  if (typeof e.code === "string") {
    return new PortError(e.code, typeof e.message === "string" ? e.message : e.code, typeof e.status === "number" ? e.status : 0, (e.params ?? {}) as Record<string, unknown>);
  }
  return new PortError("PUBLIC_NETWORK_UNAVAILABLE", error instanceof Error ? error.message : String(error));
}

const guard = async <T>(run: () => Promise<T>): Promise<T> => {
  try {
    return await run();
  } catch (error) {
    throw portError(error);
  }
};

/** The endpoints, by what each one does. */
export interface PortalRefs {
  settings: string;
  people: string;
  briefQuestions: string;
  identity: string;
  proposals: string;
  accept: string;
  sign: string;
  decline: string;
  newPrice: string;
  proposalLines: string;
  termsVersions: string;
  termsClauses: string;
  projects: string;
  milestones: string;
  deliverables: string;
  review: string;
  versions: string;
  notes: string;
  briefs: string;
  answers: string;
  invoices: string;
  sentPayment: string;
  invoiceLines: string;
  payments: string;
  /** The enquiry form's door; null on an install that has none (the form then says it cannot send). */
  enquiry: string | null;
  withdraw: string | null;
}

/** Which ref is which. Throws naming what the portal's key lacks. */
export function portalRefs(config: PublicConfigLike, tables: Record<string, string>): PortalRefs {
  const entries = Object.entries(config.refs);
  const real = realTables(tables);
  const of = (table: TableRef) => entries.filter(([ref]) => ref === real[table] || ref.startsWith(`${real[table]}_`));
  const reads = (table: TableRef, column?: string) => of(table).filter(([, r]) => r.actions.includes("read") && (column === undefined || r.expose.includes(column)));
  // A door to WRITE through takes a write: an Adminium before 0.3.9 listed columns as writable on a read-only door of the same table.
  const takesWrite = (r: PublicRefLike) => r.actions.some((action) => action === "create" || action === "update" || action === "batch");
  const writes = (table: TableRef, column: string, not?: string) =>
    of(table).filter(([, r]) => takesWrite(r) && r.writable.includes(column) && (not === undefined || !r.writable.includes(not)));
  const pick = (label: string, found: [string, unknown][]): string => {
    const ref = found[0]?.[0];
    if (ref === undefined) throw new PortError("PUBLIC_SETUP", `the portal's key has no ${label} endpoint`);
    return ref;
  };
  const identity = config.claim?.ref;
  return {
    settings: pick("studio", reads("settings", "reply_to")),
    people: pick("people", reads("people", "role_label")),
    briefQuestions: pick("brief questions", reads("brief_questions", "question")),
    identity: pick("client", identity === undefined ? reads("clients", "company") : [[identity, null]]),
    proposals: pick("proposals", reads("proposals", "scope")),
    accept: pick("accept", writes("proposals", "status", "decline_note").filter(([, r]) => r.writable.includes("signed_name"))),
    sign: pick("sign", writes("proposals", "signed_name", "status")),
    decline: pick("decline", writes("proposals", "decline_note")),
    newPrice: pick("new price", writes("proposals", "new_price_asked")),
    proposalLines: pick("proposal lines", reads("proposal_lines", "amount")),
    termsVersions: pick("terms", reads("terms_versions", "version")),
    termsClauses: pick("terms clauses", reads("terms_clauses", "body")),
    projects: pick("projects", reads("projects", "name")),
    milestones: pick("milestones", reads("milestones", "state")),
    deliverables: pick("deliverables", reads("deliverables", "title")),
    review: pick("review", writes("deliverables", "status")),
    versions: pick("versions", reads("deliverable_versions", "v")),
    notes: pick("notes", writes("deliverable_notes", "body")),
    briefs: pick("brief", writes("briefs", "status")),
    answers: pick("brief answers", writes("brief_answers", "answer")),
    invoices: pick("invoices", reads("invoices", "number")),
    sentPayment: pick("I've sent a payment", writes("invoices", "client_paid")),
    invoiceLines: pick("invoice lines", reads("invoice_lines", "amount")),
    payments: pick("payments", reads("payments", "paid_on")),
    // Found by what it does: a create on enquiries that writes what they wrote, and reads nothing back.
    enquiry: of("enquiries").find(([, r]) => r.writable.includes("body") && r.actions.includes("create") && !r.actions.includes("read"))?.[0] ?? null,
    // "Cancel a contract": an install on 0.2.7 has none, so the page offers it only where the config names it.
    withdraw: of("withdrawals").find(([, r]) => r.actions.includes("create"))?.[0] ?? null,
  };
}

const blankOrNull = (value: string | null | undefined): string | null => {
  const text = value?.trim() ?? "";
  return text === "" ? null : text;
};

/** The read endpoint of each table a client screen lists. */
function readRefOf(refs: PortalRefs, table: TableRef): string {
  const map: Partial<Record<TableRef, Exclude<keyof PortalRefs, "enquiry" | "withdraw">>> = {
    proposals: "proposals",
    proposal_lines: "proposalLines",
    terms_versions: "termsVersions",
    terms_clauses: "termsClauses",
    projects: "projects",
    milestones: "milestones",
    deliverables: "deliverables",
    deliverable_versions: "versions",
    deliverable_notes: "notes",
    briefs: "briefs",
    brief_answers: "answers",
    invoices: "invoices",
    invoice_lines: "invoiceLines",
    payments: "payments",
    people: "people",
    brief_questions: "briefQuestions",
    settings: "settings",
  };
  const key = map[table];
  if (key === undefined) throw new PortError("PUBLIC_REF_NOT_FOUND", `the clients' side reads no ${table}`);
  return refs[key];
}

const TOO_OLD = () => new PortError("PUBLIC_CLIENT_TOO_OLD", "this public client cannot sign in by link");

export interface PublicPortalOptions {
  /** The shared handover's own client (its own key), when the page has one. */
  handover?: PortalClient | null;
  /** Real table names from the customer config. */
  tables?: Record<string, string>;
}

/** The most rows one public read may ask for (a door's `max_limit`). */
const DOOR_LIMIT = 200;

export async function publicPortalPort(client: PortalClient, opts: PublicPortalOptions = {}): Promise<PortalPort> {
  const config = await guard(() => client.config());
  const tables = opts.tables ?? {};
  const refs = portalRefs(config, tables);
  const one = <R extends TableRef>(table: R, row: unknown): Tables[R] => normalise(table, (row ?? {}) as Record<string, unknown>);
  /** The signed-in client's own row (the identity entry). */
  const identity = async (): Promise<Record<string, unknown>> => {
    const found = await client.list<Record<string, unknown>>(refs.identity, { limit: 1 });
    const row = found.data[0];
    if (row === undefined) throw new PortError("PUBLIC_CLAIM_LEVEL", "no client for this session", 401);
    return row;
  };
  /*
   * A door an app's manifest makes names no column a caller may filter or
   * sort by, and Adminium refuses a list that sends either — so the whole
   * door is read (it is only this client's rows, or the studio's few) and
   * narrowed and ordered here (`listInBrowser.ts`).
   */
  const read = async <R extends TableRef>(table: R, ref: string, where?: ListCondition, order?: string, limit = 200): Promise<Tables[R][]> => {
    const rows = normaliseAll(table, (await client.list<Record<string, unknown>>(ref, { limit: DOOR_LIMIT })).data);
    return listInBrowser(rows as unknown as Record<string, unknown>[], { ...(where === undefined ? {} : { where }), ...(order === undefined ? {} : { order }), limit }) as unknown as Tables[R][];
  };

  return {
    timeZone: () => config.timezone,
    currency: () => config.currency,

    signedIn: () => client.isClaimed(),

    requestLink: (email, language) =>
      guard(async () => {
        if (client.requestLink === undefined) throw TOO_OLD();
        await client.requestLink({ email: email.trim(), lang: language });
      }),

    peekLink: (token) =>
      guard(async () => {
        if (client.peekLink === undefined) throw TOO_OLD();
        const firstName = await client.peekLink(token);
        return firstName === null ? null : { firstName };
      }),

    verifyLink: (token) =>
      guard(async () => {
        if (client.openLink === undefined) throw TOO_OLD();
        let opened: unknown;
        try {
          opened = await client.openLink(token);
        } catch (error) {
          // A link for another surface of this install, used here and spent nothing: the same link, on its own address.
          const home = (error as { elsewhere?: { home?: string } | null }).elsewhere?.home;
          if (home !== undefined) leaveForHome(home, `c#${token}`);
          throw error;
        }
        if (!opened) throw new PortError("LINK_EXPIRED", "this link was used or has expired", 410);
      }),

    verifyCode: (email, code) =>
      guard(async (): Promise<CodeResult> => {
        if (client.verifyLinkCode === undefined) throw TOO_OLD();
        let result: Awaited<ReturnType<NonNullable<typeof client.verifyLinkCode>>>;
        try {
          result = await client.verifyLinkCode({ email: email.trim(), code: code.trim() });
        } catch (error) {
          // The code from a link for another surface: typed there instead, nothing spent here.
          const home = (error as { elsewhere?: { home?: string } | null }).elsewhere?.home;
          if (home !== undefined) leaveForHome(home);
          throw error;
        }
        return result.ok ? { ok: true } : { ok: false, triesLeft: result.triesLeft };
      }),

    resendFromLink: (token) =>
      guard(async () => {
        if (client.resendLink === undefined) throw TOO_OLD();
        await client.resendLink(token);
      }),

    signOut: () => guard(() => client.signOut()),

    studio: () =>
      guard(async (): Promise<PublicStudio> => {
        const [settings, people, briefQuestions, legal] = await Promise.all([
          read("settings", refs.settings, undefined, undefined, 1),
          read("people", refs.people, undefined, "position.asc"),
          read("brief_questions", refs.briefQuestions, undefined, "position.asc"),
          readLegal(client as never),
        ]);
        return { settings: settings[0] ?? null, people, briefQuestions, legal };
      }),

    me: () =>
      guard(async (): Promise<Me> => {
        const row = await identity();
        return { company: String(row["company"] ?? ""), contact_name: String(row["contact_name"] ?? "") };
      }),

    list: (table, where, order, limit) => guard(() => read(table, readRefOf(refs, table), where, order, limit)),

    documentUrl: (kind: DocumentKind, table, id, locale, period) =>
      guard(async () => {
        if (client.documents === undefined) throw new PortError("PUBLIC_CLIENT_TOO_OLD", "this public client has no documents");
        // A statement is over the client themselves (their own row, whatever id the page had to hand).
        if (kind === "statement") {
          const me = await identity();
          const doc = await client.documents.render({ kind, ref: refs.identity, id: me["id"] as number, locale, period: period ?? "all" });
          return client.documents.contentUrl(doc.id);
        }
        const ref = table === "payments" ? refs.payments : table === "proposals" ? refs.proposals : refs.invoices;
        const doc = await client.documents.render({ kind, ref, id, locale });
        return client.documents.contentUrl(doc.id);
      }),

    fileUrl: () => {
      // Files come with the session now (`file`), never as a bare link.
      throw new PortError("PUBLIC_CLIENT_TOO_OLD", "files are fetched with the session");
    },

    file: (table, id, column) =>
      guard(async () => {
        if (client.file === undefined) throw TOO_OLD();
        return client.file(readRefOf(refs, table), id, column);
      }),

    paymentInstructions: async () => {
      // Built against the verified add-on settings read; a client without it (npm 0.3.0) or a
      // refusal reads as "none", and the invoice page says where else the details are.
      if (client.addOnSettings === undefined) return null;
      try {
        const value = (await client.addOnSettings("invoices"))["payment_instructions"];
        return typeof value === "string" && value.trim() !== "" ? value : null;
      } catch {
        return null;
      }
    },

    payOnline: async () => {
      // A client without the payments calls, or any refusal, reads as "not online": the page as it always was.
      if (client.payments === undefined) return { online: false, test: false };
      try {
        const answer = await client.payments.available();
        return { online: answer.online === true, test: answer.test === true };
      } catch {
        return { online: false, test: false };
      }
    },
    payInvoice: (id) =>
      guard(async () => {
        if (client.payments === undefined) throw new PortError("PUBLIC_CLIENT_TOO_OLD", "this public client cannot start a payment");
        // The invoice is named by the door the client reads it through; the amount is Adminium's, never the page's.
        const { payUrl } = await client.payments.start(refs.invoices, String(id));
        return { payUrl };
      }),
    payState: (id) =>
      guard(async () => {
        // A client that cannot ask says nothing was started: the invoice alone says how it stands.
        if (client.payments === undefined) return "none";
        // Read through the door the client reads the invoice by, as a start is.
        return (await client.payments.state(refs.invoices, String(id))).state;
      }),

    accept: (id, signedName, earlyStart) =>
      guard(async () => one("proposals", await client.update(refs.accept, String(id), { status: "accepted", signed_name: signedName.trim(), ...(earlyStart === true ? { early_start: true } : {}) }))),
    sign: (id, signedName) => guard(async () => one("proposals", await client.update(refs.sign, String(id), { signed_name: signedName.trim() }))),
    decline: (id, note) => guard(async () => one("proposals", await client.update(refs.decline, String(id), { status: "declined", decline_note: note === null || note.trim() === "" ? null : note.trim() }))),
    askNewPrice: (id) => guard(async () => one("proposals", await client.update(refs.newPrice, String(id), { new_price_asked: true }))),
    review: (id, status, note) =>
      guard(async () => one("deliverables", await client.update(refs.review, String(id), status === "changes" ? { status, review_note: note } : { status }))),
    addNote: (note: ClientNote) =>
      guard(async () =>
        one(
          "deliverable_notes",
          await client.create(refs.notes, { deliverable_id: note.deliverable_id, version_id: note.version_id, body: note.body, pin_x: note.pin_x, pin_y: note.pin_y }),
        ),
      ),
    saveAnswer: (briefId, questionKey, answer, existing) =>
      guard(async () =>
        one(
          "brief_answers",
          existing === null ? await client.create(refs.answers, { brief_id: briefId, question_key: questionKey, answer }) : await client.update(refs.answers, String(existing), { answer }),
        ),
      ),
    sendBrief: (briefId) => guard(async () => one("briefs", await client.update(refs.briefs, String(briefId), { status: "sent" }))),
    sentPayment: (id, payment: SentPayment) =>
      guard(async () =>
        one(
          "invoices",
          await client.update(refs.sentPayment, String(id), {
            client_paid: true,
            client_paid_on: payment.on,
            client_paid_amount: payment.amount === null || payment.amount.trim() === "" ? null : payment.amount.trim(),
            client_paid_note: payment.note === null || payment.note.trim() === "" ? null : payment.note.trim(),
          }),
        ),
      ),

    ...(refs.withdraw === null
      ? {}
      : {
          withdraw: (form: WithdrawalForm) =>
            guard(async (): Promise<WithdrawalReceipt> => {
              const row = await client.create<Record<string, unknown>>(
                refs.withdraw!,
                { name: form.name, order_ref: form.order_ref, scope: form.scope, which: form.which, email: form.email, language: form.language },
              );
              const r = (row ?? {}) as { number?: unknown; received_at?: unknown };
              return { number: typeof r.number === "string" ? r.number : null, received_at: typeof r.received_at === "string" ? r.received_at : null };
            }),
        }),

    sendEnquiry: (form: EnquiryForm) =>
      guard(async () => {
        if (refs.enquiry === null) throw new PortError("PUBLIC_REF_NOT_FOUND", "this studio takes no enquiries here", 404);
        const row = await client.create<Record<string, unknown>>(refs.enquiry, {
          name: form.name.trim(),
          email: form.email.trim(),
          body: form.body.trim(),
          business: blankOrNull(form.business),
          trade: blankOrNull(form.trade),
          budget: blankOrNull(form.budget),
          start_when: blankOrNull(form.start_when),
        });
        const at = (row as { received_at?: unknown } | null)?.received_at;
        return { received_at: typeof at === "string" ? at : null };
      }),

    openHandover: (token) =>
      guard(async (): Promise<HandoverView> => {
        const h = opts.handover;
        if (h === null || h === undefined || h.openShared === undefined) throw new PortError("PUBLIC_CLIENT_TOO_OLD", "this page has no handover key");
        const opened = await h.openShared(token);
        if (opened === "unknown") throw new PortError("LINK_UNKNOWN", "this link opens nothing", 404);
        if (opened === "closed") throw new PortError("LINK_STOPPED", "this link has been stopped or has expired", 410);
        const hc = await h.config();
        const real = realTables(tables);
        const href = (table: TableRef) => Object.keys(hc.refs).find((ref) => ref === real[table] || ref.startsWith(`${real[table]}_`)) ?? real[table];
        const list = async <R extends TableRef>(table: R) => normaliseAll(table, (await h.list<Record<string, unknown>>(href(table), { limit: 200 })).data);
        const [settings, projects, fonts, files, deliverables, versions] = await Promise.all([
          list("settings"),
          list("projects"),
          list("project_fonts"),
          list("handover_files"),
          list("deliverables"),
          list("deliverable_versions"),
        ]);
        const project = projects[0];
        if (project === undefined) throw new PortError("LINK_STOPPED", "this link has been stopped", 410);
        // A stored file comes through the share link's own session, never the signed-in client's.
        const fetchFile = h.file;
        const file =
          fetchFile === undefined ? undefined : (table: "deliverable_versions" | "handover_files", id: Id, column: "file") => guard(() => fetchFile.call(h, href(table), id, column));
        return { studio: settings[0] ?? null, project, fonts, files, deliverables, versions, ...(file === undefined ? {} : { file }) };
      }),
  };
}
