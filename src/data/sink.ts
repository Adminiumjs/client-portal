/**
 * Where the desk's writes go, and how an action that writes several rows
 * survives a failure half-way.
 *
 * ── The sink ────────────────────────────────────────────────────────────────
 *
 *   sessionSink   Adminium's data API, as the signed-in staff member: every
 *                 row lands in the real table (the name the install gave it),
 *                 under the person's grants and the audit trail, with every
 *                 rule Adminium keeps applied on the way in — numbers, totals,
 *                 balances, stamps, states and locks. The answer is the saved
 *                 row, as the server decided it.
 *   the demo      the same calls against the in-memory studio (`demo/world.ts`).
 *
 * A write that fails throws a `SinkError` whose `kind` says what to DO:
 *
 *   signed-out   401 — sign in again; nothing more is saved until then
 *   refused      a 4xx the server means — a locked document (`RECORD_LOCKED`),
 *                a payment over the balance (`BALANCE_EXCEEDED`), a move the
 *                states don't allow (`STATE_MOVE_REFUSED`), an empty document
 *                sent (`DOCUMENT_EMPTY`), a value refused: never accepted as it is
 *   offline      no answer, a 5xx, or a lock the server asks to retry — try again
 *
 * ── Actions that write several rows (`runSteps`) ────────────────────────────
 *
 * Starting a project writes the project, its milestones, the first stage's
 * invoice draft and its line. A failure half-way must not leave the studio to
 * clean up, and a retry must not write anything twice. So such an action is a
 * STEP LIST, run with one ACTION KEY made when the action starts and kept until
 * it succeeds:
 *
 *   - every row a step creates carries `client_key` = the step's own key (the
 *     action key with its first group replaced by the step name's hash —
 *     36 characters, the same on every retry, different for every step);
 *   - a retry skips the steps this browser saw finish, and runs the rest from
 *     the first step not done;
 *   - if this browser lost track (a reload), a create whose `client_key` is
 *     already taken — "a unique hit on the step's own client_key" — reads as
 *     ALREADY SAVED: the sink finds that row and answers with it, and the
 *     action carries on;
 *   - the row that makes the action VISIBLE is the last step, so a half-done
 *     action never shows as done;
 *   - nothing is ever undone by a compensating delete.
 *
 * Only a found action key counts as saved: every other unique clash (an email
 * another client has) is a refusal the screen must show.
 */
import { APP_KEY } from "../surface-nav.ts";
import { INSTALL_HEADER, type SessionTransport } from "./sessionSource.ts";
import type { DeskWrites, RowValues } from "./ports.ts";
import { normalise } from "./rows.ts";
import type { Id, TableRef, Tables } from "./types.ts";

// ── refusals ────────────────────────────────────────────────────────────────

export type SinkErrorKind = "signed-out" | "refused" | "offline";

export class SinkError extends Error {
  readonly kind: SinkErrorKind;
  readonly status: number;
  readonly code: string;
  /** The column the server refused, when it named one. */
  readonly field: string | null;
  /** The refusal's own details (`balance`, `reason` …), when it gave any. */
  readonly details: Record<string, unknown>;

  constructor(message: string, kind: SinkErrorKind, status: number, code: string, field: string | null = null, details: Record<string, unknown> = {}) {
    super(message);
    this.name = "SinkError";
    this.kind = kind;
    this.status = status;
    this.code = code;
    this.field = field;
    this.details = details;
  }
}

/** What an answer means, before any action key is looked up. */
export function kindOfStatus(status: number, code = ""): SinkErrorKind {
  if (status === 401) return "signed-out";
  // A lost lock race or a busy database: the server says try again.
  if (status === 0 || status === 429 || status >= 500 || code === "WRITE_CONFLICT" || code === "NUMBER_BUSY") return "offline";
  return "refused";
}

interface ErrorLike {
  status?: number;
  code?: string;
  message?: string;
  details?: unknown;
}

function detailsOf(error: ErrorLike): Record<string, unknown> {
  return typeof error.details === "object" && error.details !== null ? (error.details as Record<string, unknown>) : {};
}

/** The first column a refused write names (`details.fields` on a 422, `details.column` on a 409). */
function fieldOf(error: ErrorLike): string | null {
  const details = detailsOf(error);
  const fields = details["fields"];
  if (typeof fields === "object" && fields !== null) return Object.keys(fields)[0] ?? null;
  return typeof details["column"] === "string" ? details["column"] : null;
}

export function asSinkError(error: unknown): SinkError {
  if (error instanceof SinkError) return error;
  const e = (error ?? {}) as ErrorLike;
  const status = typeof e.status === "number" ? e.status : 0;
  const code = e.code ?? (status === 0 ? "NETWORK" : "INTERNAL");
  return new SinkError(e.message ?? "The change could not be saved.", kindOfStatus(status, code), status, code, fieldOf(e), detailsOf(e));
}

/** A unique clash on the row's own action key: the row an earlier try saved. */
export const isOwnKeyClash = (error: SinkError, values: RowValues): boolean =>
  error.status === 409 && error.code === "UNIQUE_VIOLATION" && typeof values["client_key"] === "string" && (error.field === null || error.field === "client_key");

// ── the session sink ────────────────────────────────────────────────────────

export interface SessionSinkOptions {
  /** The signed-in person's CSRF token, for the two writes that are not JSON through the transport. */
  csrfToken: () => string | null;
  /**
   * This install's id (the staff config's `installId`): sent as
   * `X-Adminium-Install` on the calls the transport cannot carry, as the
   * transport sends it on its own, and what picks this install's copy of an
   * add-on from the add-ons' list. Absent from an older Adminium.
   */
  installId?: string | null;
  /**
   * This install's address slug (the staff config's `installSlug`): `""` or
   * absent for the install that owns the plain addresses. A later install's
   * email templates are stored under keys of their own, and this names them.
   */
  installSlug?: string | null;
  /** Test seam. */
  fetchImpl?: typeof fetch;
}

/**
 * The key Adminium stores one install's copy of a template this app ships
 * under: the key itself for the install that owns the plain addresses,
 * `<app>-<slug>-<rest>` for a later one (`clients-invoice-sent` →
 * `clients-kiln-invoice-sent`), cut to the column's 80. The same rule as the
 * engine's `installTemplateKey` (`apps/server/src/installs/resolve.ts`): the
 * templates route takes the stored key as it is and reads no install header,
 * so the desk must name it.
 *
 * Only this app's own templates move: they are the keys that start with
 * `<app>-`. Adminium's own (`sign-in-link`) are one per server.
 */
export function installTemplateKey(templateKey: string, appKey: string, slug: string | null | undefined): string {
  const head = `${appKey}-`;
  if (slug === null || slug === undefined || slug === "" || !templateKey.startsWith(head)) return templateKey;
  return `${head}${slug}-${templateKey.slice(head.length)}`.slice(0, 80);
}

const keyOf = (id: Id): string => encodeURIComponent(String(id));

/** One row of `GET /api/v1/add-ons`, as far as the desk reads it. */
export interface AddOnListRow {
  key: string;
  settings?: { key: string }[];
  settingValues?: Record<string, unknown>;
  /** The add-on's own install (Adminium 0.3.49+): one add-on may be installed once per database. */
  installId?: string;
  attachments?: { attachedTo: string; enabled: boolean; installId?: string; hostInstall?: string }[];
}

/**
 * THIS install's copy of an add-on, from the add-ons' list.
 *
 * An add-on may be installed once per database, so the list can hold two rows
 * of one key; each attachment names the app install it joins
 * (`hostInstall`). The row attached to this install is the one meant; reading
 * the first by key could show another practice's settings. An Adminium older
 * than installs per database sends no install fields and one row per key:
 * then the key alone picks it, as before. A single row of the key is that
 * copy whatever it is attached to (a copy kept once per server).
 */
export function addOnRowFor(rows: readonly AddOnListRow[], addOnKey: string, installId: string | null | undefined): AddOnListRow | undefined {
  const ofKey = rows.filter((a) => a.key === addOnKey);
  if (installId === null || installId === undefined || installId === "") return ofKey[0];
  const mine = ofKey.find((a) => (a.attachments ?? []).some((at) => at.hostInstall === installId));
  if (mine !== undefined) return mine;
  const knowsInstalls = ofKey.some((a) => a.installId !== undefined || (a.attachments ?? []).some((at) => at.hostInstall !== undefined));
  if (!knowsInstalls || ofKey.length === 1) return ofKey[0];
  return undefined;
}

export function sessionSink(transport: SessionTransport, tableOf: Readonly<Record<TableRef, string>>, opts: SessionSinkOptions): DeskWrites {
  const doFetch = opts.fetchImpl ?? globalThis.fetch.bind(globalThis);
  const installId = typeof opts.installId === "string" && opts.installId !== "" ? opts.installId : null;
  const path = async (ref: TableRef, id?: Id): Promise<string> => {
    const conn = await transport.connection();
    const base = `/api/v1/data/${encodeURIComponent(conn)}/${encodeURIComponent(tableOf[ref])}`;
    return id === undefined ? base : `${base}/${keyOf(id)}`;
  };
  /** One retry with a fresh token when the session's has rotated. */
  const send = async <T>(url: string, method: "POST" | "PATCH" | "DELETE", body?: unknown): Promise<T> => {
    try {
      return await transport.mutate<T>(url, method, body);
    } catch (error) {
      if ((error as ErrorLike).code !== "CSRF_FAILED") throw asSinkError(error);
      await transport.refresh().catch(() => undefined);
      try {
        return await transport.mutate<T>(url, method, body);
      } catch (again) {
        throw asSinkError(again);
      }
    }
  };
  /** A call the transport cannot carry: a file's bytes, a PUT, or the add-ons' list. */
  const raw = async <T>(url: string, method: "GET" | "POST" | "PUT", body?: BodyInit, contentType = "application/json"): Promise<T> => {
    let response: Response;
    try {
      const token = opts.csrfToken();
      response = await doFetch(url, {
        method,
        credentials: "same-origin",
        headers: {
          accept: "application/json",
          ...(body === undefined ? {} : { "content-type": contentType }),
          ...(token === null || method === "GET" ? {} : { "x-adminium-csrf": token }),
          ...(installId === null ? {} : { [INSTALL_HEADER]: installId }),
        },
        ...(body === undefined ? {} : { body }),
      });
    } catch (error) {
      throw asSinkError({ status: 0, code: "NETWORK", message: error instanceof Error ? error.message : String(error) });
    }
    let reply: unknown = null;
    try {
      reply = await response.json();
    } catch {
      // 204, or a proxy's page.
    }
    if (!response.ok) {
      const envelope = reply as { error?: { code?: string; message?: string; details?: unknown } } | null;
      throw asSinkError({ status: response.status, code: envelope?.error?.code ?? "INTERNAL", message: envelope?.error?.message ?? `status ${String(response.status)}`, details: envelope?.error?.details });
    }
    return reply as T;
  };
  /** The row an earlier try of this action saved, found by its key. */
  const byClientKey = async (ref: TableRef, key: string): Promise<Record<string, unknown> | null> => {
    const found = await transport.port.list<Record<string, unknown>>(ref, { limit: 1, offset: 0, where: { column: "client_key", op: "eq", value: key } });
    return found.data[0] ?? null;
  };

  return {
    async insert(ref, values) {
      try {
        const reply = await send<{ data?: Record<string, unknown> }>(await path(ref), "POST", { values });
        return normalise(ref, reply.data ?? {});
      } catch (error) {
        const refused = asSinkError(error);
        if (isOwnKeyClash(refused, values)) {
          const earlier = await byClientKey(ref, values["client_key"] as string).catch(() => null);
          if (earlier !== null) return normalise(ref, earlier);
        }
        throw refused;
      }
    },
    async update(ref, id, patch) {
      const reply = await send<{ data?: Record<string, unknown> }>(await path(ref, id), "PATCH", { values: patch });
      return normalise(ref, reply.data ?? {});
    },
    async remove(ref, id) {
      await send<unknown>(`${await path(ref, id)}?confirm=true`, "DELETE");
    },
    async upload(ref, column, file, filename) {
      const params = new URLSearchParams({ filename, connectionId: await transport.connection(), table: tableOf[ref], column });
      const reply = await raw<{ data?: { id?: string }; ref?: string }>(`/api/v1/files?${params.toString()}`, "POST", file, file.type || "application/octet-stream");
      const value = reply.ref ?? reply.data?.id;
      if (value === undefined) throw new SinkError("the upload answered with no file", "refused", 500, "UPLOAD_NO_REF");
      return value;
    },
    async regenerateCode<R extends TableRef>(ref: R, id: Id, column: string): Promise<Tables[R]> {
      const reply = await send<{ data?: Record<string, unknown> }>(`${await path(ref, id)}/regenerate-code`, "POST", { column });
      return normalise(ref, reply.data ?? {});
    },
    /*
     * An add-on's stored settings and declared keys, from its entry in
     * `GET /api/v1/add-ons` (any signed-in person; no secret is in it).
     */
    async addOnSettings(addOnKey) {
      const reply = await raw<{ addOns?: AddOnListRow[] }>("/api/v1/add-ons", "GET");
      const addOn = addOnRowFor(reply.addOns ?? [], addOnKey, installId);
      return addOn === undefined ? null : { values: addOn.settingValues ?? {}, declared: (addOn.settings ?? []).map((s) => s.key) };
    },
    async saveAddOnSettings(addOnKey, values) {
      const reply = await raw<{ values?: Record<string, unknown> }>(`/api/v1/add-ons/${encodeURIComponent(addOnKey)}/settings`, "PUT", JSON.stringify({ values }), "application/json");
      return reply.values ?? {};
    },
    /*
     * An email template as it stands in Adminium (`GET /api/v1/email-templates/:key/:locale`,
     * any signed-in person), and a test send of a document through it
     * (`POST /api/v1/email-templates/:id/test-send`, a settings manager's).
     */
    async emailTemplate(key, locale) {
      try {
        const reply = await raw<{ id?: string; name?: string; document?: { subject?: string; preheader?: string; blocks?: { id?: string; block?: string; data?: Record<string, unknown> }[]; footer?: string } }>(
          `/api/v1/email-templates/${encodeURIComponent(installTemplateKey(key, APP_KEY, opts.installSlug))}/${encodeURIComponent(locale)}`,
          "GET",
        );
        if (typeof reply.id !== "string" || reply.document === undefined) return null;
        const doc = reply.document;
        return {
          id: reply.id,
          name: reply.name ?? key,
          subject: doc.subject ?? "",
          preheader: doc.preheader ?? "",
          blocks: (doc.blocks ?? []).map((b, i) => ({ id: b.id ?? String(i), block: b.block ?? "", data: b.data ?? {} })),
          footer: doc.footer ?? "",
        };
      } catch (error) {
        if (asSinkError(error).status === 404) return null;
        throw error;
      }
    },
    async systemActions() {
      const reply = await raw<{ data?: { systemActions?: unknown } }>("/api/v1/bootstrap", "GET");
      const held = reply.data?.systemActions;
      return Array.isArray(held) ? held.filter((a): a is string => typeof a === "string") : [];
    },
    /*
     * The skin package the clients' pages wear: their own served config
     * (`<clients>/surface-config.json`, public, the same file their start
     * reads), its `skin` entry's name (else its key) and `set: "server"`.
     * Anything unread is no package: the banner only says what it knows.
     */
    async skinPackage(clientsBase) {
      try {
        const res = await doFetch(`${clientsBase.endsWith("/") ? clientsBase : `${clientsBase}/`}surface-config.json`, { credentials: "same-origin", cache: "no-store" });
        if (!res.ok) return null;
        const skin = ((await res.json()) as { skin?: { key?: unknown; name?: unknown; set?: unknown } | null }).skin;
        const name = typeof skin?.name === "string" && skin.name !== "" ? skin.name : skin?.key;
        return typeof name === "string" && name !== "" ? { name, server: skin?.set === "server" } : null;
      } catch {
        return null;
      }
    },
    /*
     * An invoice's pay link, as Adminium's payment panel makes it: the one a
     * client already holds while it works (`POST /payments/links/current`),
     * else a new one (`POST /payments/links`). Each asks the invoice's update
     * grant; the invoices are an invoice shape's, so the record is a `shape`.
     */
    async payLink(invoiceId) {
      // The record as Adminium's payments name it: the connection, the invoices table's id there, the row's key.
      const payable = { kind: "shape", connectionId: await transport.connection(), tableName: await transport.tableId(tableOf.invoices), rowKey: String(invoiceId) };
      const current = await send<{ data?: { url?: string; expiresAt?: number } | null }>("/api/v1/payments/links/current", "POST", payable);
      if (typeof current.data?.url === "string" && typeof current.data.expiresAt === "number") return { url: current.data.url, expiresAt: current.data.expiresAt };
      const made = await send<{ data?: { link?: { url?: string; expiresAt?: number } } }>("/api/v1/payments/links", "POST", payable);
      const link = made.data?.link;
      if (typeof link?.url !== "string" || typeof link.expiresAt !== "number") throw new SinkError("the pay link came back empty", "refused", 500, "PAY_LINK_EMPTY");
      return { url: link.url, expiresAt: link.expiresAt };
    },
    async testEmail(templateId, to, document) {
      const reply = await raw<{ queued?: number }>(`/api/v1/email-templates/${encodeURIComponent(templateId)}/test-send`, "POST", JSON.stringify({ to, document }), "application/json");
      return { queued: reply.queued ?? 0 };
    },
  };
}

// ── action keys and step lists ──────────────────────────────────────────────

/** A fresh action key (36 characters, as `client_key` holds). */
export function actionKey(): string {
  return typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/x/g, () => Math.floor(Math.random() * 16).toString(16));
}

/** FNV-1a, 32 bits, as 8 hex characters. */
function hash8(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

/**
 * The key one step of an action writes with: the action key with its first
 * group (8 characters) replaced by the step name's hash. Still 36 characters,
 * the same on every retry, and different for every step of one action.
 */
export function stepKey(action: string, step: string): string {
  return `${hash8(step)}${action.slice(8)}`;
}

/** What a step can see: its own key, and what the steps before it answered. */
export interface StepContext {
  /** This step's `client_key`. */
  key: string;
  /** The answer of an earlier step, by name. */
  result<T>(name: string): T;
  /** Whether an earlier step ran (a conditional step may be absent). */
  has(name: string): boolean;
}

export interface Step {
  /** Unique within the action; also what its key is made from. */
  name: string;
  run: (ctx: StepContext) => Promise<unknown>;
}

/** One run of an action: its key, and the steps this browser saw finish. */
export interface StepRun {
  key: string;
  done: Record<string, unknown>;
}

export function newRun(key: string = actionKey()): StepRun {
  return { key, done: {} };
}

/** A step list that stopped: which step, and why. */
export class StepFailure extends Error {
  readonly step: string;
  readonly cause: SinkError;
  /** How many steps had finished before it (0 = nothing was saved). */
  readonly finished: number;
  constructor(step: string, cause: SinkError, finished: number) {
    super(`step "${step}" did not save: ${cause.message}`);
    this.name = "StepFailure";
    this.step = step;
    this.cause = cause;
    this.finished = finished;
  }
}

/**
 * Run a step list, resuming `run`: a step it already finished is skipped (its
 * answer reused), and the first one not done runs next. Throws a
 * `StepFailure` at the first step that does not save; `run.done` then holds
 * everything that did, so calling again with the same `run` finishes it.
 */
export async function runSteps(run: StepRun, steps: readonly Step[]): Promise<Record<string, unknown>> {
  const names = new Set<string>();
  const hashes = new Set<string>();
  for (const step of steps) {
    if (names.has(step.name)) throw new Error(`two steps are called "${step.name}"`);
    names.add(step.name);
    hashes.add(hash8(step.name));
  }
  if (hashes.size !== names.size) throw new Error("two step names make the same key; rename one");

  let finished = Object.keys(run.done).filter((name) => names.has(name)).length;
  for (const step of steps) {
    if (step.name in run.done) continue;
    const ctx: StepContext = {
      key: stepKey(run.key, step.name),
      result<T>(name: string): T {
        if (!(name in run.done)) throw new Error(`step "${step.name}" needs "${name}", which has not run`);
        return run.done[name] as T;
      },
      has: (name) => name in run.done,
    };
    try {
      run.done[step.name] = await step.run(ctx);
    } catch (error) {
      throw new StepFailure(step.name, asSinkError(error), finished);
    }
    finished += 1;
  }
  return run.done;
}
