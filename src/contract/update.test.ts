/**
 * THE CLIENT PORTAL'S UPDATE CONTRACT: THE RELEASED 0.2.0, UPDATED IN PLACE.
 *
 * On a BUILT Adminium with Invoices & Receipts, on SQLite, Postgres and MySQL,
 * along the path a studio takes:
 *
 *   1. install the RELEASED 0.2.0 — the published tarball's own bytes
 *      (`CONTRACT_FROM_TARBALL`), refused unless they hash to what
 *      RELEASES.json recorded — on the Adminium it was released for
 *      (`CONTRACT_FROM_ADMINIUM`, 0.3.3), as an operator's Adminium was
 *      handed it;
 *   2. its own sample, added at 10:00 on Tuesday 28 July 2026 at the studio;
 *   3. a studio and its clients at work in 0.2.0, through 0.2.0's own doors:
 *      a payment and a void on sample invoices; a new client with a proposal
 *      sent and an invoice sent and part-paid; one client signing in by an
 *      emailed link to accept the proposal still out, another to leave a note
 *      on her work — and the outbox's messages about all of it, settled;
 *      an invoice emailed to a client, in 0.2.0's own words;
 *   4. ADMINIUM UPGRADED IN PLACE: that Adminium stopped, and the one this
 *      build needs (`ADMINIUM_REPO`) started on the same data directory,
 *      secret and database, as a studio upgrades it — the app still 0.2.0;
 *      every table of the app read straight from the database (each value as
 *      the engine spells it, each column as the engine declares it) and over
 *      HTTP: the snapshot;
 *   5. THIS build (0.2.2) uploaded; the update's plan is new tables and new
 *      columns only — nothing dropped, renamed or rewritten — and it applies;
 *   6. every row that was there is unchanged, byte for byte, and every column
 *      declaration too, but for what the plan said it adds; the new tables
 *      exist with the manifest's columns;
 *   7. the new record pages; the new tables granted to Studio and Studio
 *      manager exactly as the manifest says;
 *   8. the outbox's new kind `new-enquiry` tells the studio of a web enquiry;
 *   9. the money still settles: new payments on invoices made in 0.2.0 move
 *      their balances, and an overpayment is refused;
 *  10. THE SAMPLE ON UPDATE: an update adds no sample rows (the studio is
 *      live: the back office's sample — time, purchases, suppliers — never
 *      lands beside a studio's real books), the 0.2.0 sample stays exactly the
 *      one recorded, adding it again is refused and writes nothing; removing
 *      it afterwards keeps every row the studio and its clients made; and
 *      the new release's sample, added after that, never writes a row twice.
 *
 * The emails 0.2.0 could not write (its words asked a date column for a
 * time's form, which nothing fills): marked failed at send, they stay failed
 * through the update, and go in 0.2.1's words once someone queues them again.
 *
 * And what an update must keep of the promises a fresh install makes: the
 * guest key reaches the new public enquiry door; the handover link's own key
 * still opens the links already sent; a link column the update adds keeps its
 * one-of-a-kind rule, and the time it bills keeps its hours until a void
 * invoice lets go of it; a text default is declared as it was; and a sample
 * row the update only widened is not counted as the studio's change.
 *
 * It runs where the plain contract runs (`contract.test.ts`), with the
 * published tarball of the release it updates and a built checkout of the
 * Adminium it was released for; `ADMINIUM_REQUIRE_CONTRACT` (`1` or `true`)
 * makes a missing one a failure.
 */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { DEMO_START, DEMO_ZONE } from "../lib/clock.ts";
import { DEMO_CURRENCY, DEMO_SETTINGS } from "../demo/sample.ts";
import { TABLES } from "../manifest/tables.ts";
import { ROLES } from "../manifest/roles.ts";
import { PAGE_REFS } from "../manifest/pages.ts";
import type { Id } from "../data/types.ts";
import {
  addOnBundle,
  appBundle,
  boot,
  Caller,
  ENGINES,
  FROM_ADMINIUM,
  FROM_NODE_OPTIONS,
  missing,
  ok,
  PORTS_PER_ENGINE,
  rawTables,
  releasedBundle,
  releasedMissing,
  solve,
  until,
  type Engine,
  type RawTable,
  type Server,
} from "./harness.ts";

type Row = Record<string, unknown> & { id: Id };
type Refs = Record<string, { actions: string[]; writable: string[]; expose: string[] }>;

/** A value as `rawTables` spells it, back to its text (SQLite's `quote()` wraps text in single quotes). */
const unquote = (value: string | null | undefined): string => {
  const text = String(value ?? "");
  return /^'.*'$/s.test(text) ? text.slice(1, -1).replace(/''/g, "'") : text;
};

const REQUIRED = ["1", "true"].includes(process.env["ADMINIUM_REQUIRE_CONTRACT"] ?? "");
const why = missing() ?? releasedMissing();
if (why !== null && REQUIRED) throw new Error(`the update contract must run here, and cannot: ${why}`);
/** After the plain contract's three engines (or `CONTRACT_UPDATE_PORT_BASE`): its own servers and databases, so the files run side by side. */
const PORT_BASE = Number(process.env["CONTRACT_UPDATE_PORT_BASE"] ?? Number(process.env["CONTRACT_PORT_BASE"] ?? 4870) + 3 * PORTS_PER_ENGINE);
const database = (engine: Engine) => `cp_update_${engine}${process.env["CONTRACT_DB_SUFFIX"] ?? ""}`;
const ADMIN = { email: process.env["E2E_ADMIN_EMAIL"] ?? "e2e@adminium.local", password: process.env["E2E_ADMIN_PASSWORD"] ?? "adminium-e2e-password" };
const CLEO = { email: "cleo@marigoldlane.example", name: "Cleo Nkemdi" };
const AMARA = { email: "amara@hearthandloaf.example" };
/** A client on an address the outbox writes to (it skips the sample's reserved `.example` before it reads a template). */
const FERN = { email: "fern@studio-update.net", company: "Dalby Print", name: "Fern Dalby" };

/** What 0.2.1 adds to 0.2.0's tables, from the manifest: the update's plan must be exactly this. */
const NEW_TABLES = ["events", "expenses", "running_costs", "suppliers", "time_entries", "withdrawals"];
/**
 * What the update adds to tables that were there: the hours and purchases a
 * line bills, and — the invoices on the invoice shape's second version — what
 * an online payment fills (written by Adminium alone) and the way it is paid.
 */
const NEW_COLUMNS: Record<string, string[]> = {
  // plan 84: the studio's brand, its address and "Sells to consumers in the EU"; a client's private-person mark; a
  // proposal's early-start request; the outbox's links to a terms version and a cancellation
  settings: ["accent", "accent_dark", "address", "eu_on", "look", "sells_eu", "tagline"],
  clients: ["private_person"],
  proposals: ["early_start", "early_start_at"],
  messages: ["terms_version_id", "withdrawal_id"],
  invoice_lines: ["expense_id", "time_entry_id"],
  payments: ["approval_code", "card_last4", "net_amount", "payment_ref", "provider", "refunded_amount"],
};
/** A number, or a yes/no as each engine spells it (Postgres `false`/`f`, MySQL and SQLite 0 and 1) as 0 or 1. */
const yesNo = (v: unknown): number => (v === true || v === "true" || v === "t" ? 1 : v === false || v === "false" || v === "f" ? 0 : Number(v));
/** The yes/no columns plan 84 adds: a row that was there reads no (their default). */
const FILLED_NO = ["private_person", "early_start", "sells_eu"];
const NEW_ENUM_VALUES: Record<string, Record<string, string[]>> = { messages: { kind: ["new-enquiry", "contract-confirmation", "withdrawal-receipt"] }, payments: { method: ["online"] } };
/**
 * A payment that was there was refunded nothing and keeps all it paid: the
 * two columns of the new ones that are worked out for it, and what each holds.
 */
const FILLED_ON_PAYMENTS: Record<string, (row: Record<string, string | null>) => number> = {
  refunded_amount: () => 0,
  net_amount: (row) => Number(row["amount"]),
};
const NEW_PAGES = ["clients-cancellations", "clients-expenses", "clients-running-costs", "clients-studio-dates", "clients-suppliers", "clients-time"];

/** The yes/no columns of a table, as the manifest being installed declares them. */
const yesNoColumns = (ref: string): string[] => {
  const columns = ((TABLES as unknown as { ref: string; columns: { ref: string; type: string }[] }[]).find((t) => t.ref === ref)?.columns ?? []);
  return columns.filter((c) => c.type === "bool").map((c) => c.ref);
};

const released = why === null ? releasedBundle() : null;
const FROM = released?.version ?? "0.2.0";
const TO = why === null ? appBundle().version : "0.2.2";

describe.skipIf(why !== null)(`the update of a live ${FROM} install to ${TO}${why === null ? "" : ` — skipped: ${why}`}`, () => {
  ENGINES.forEach(([engine, available], index) => {
    describe.skipIf(!available)(`on ${engine}`, () => {
      const port = PORT_BASE + index * PORTS_PER_ENGINE;
      let server: Server;
      let staff: Caller;
      let connectionId = "";
      let prefix = "";
      let real: Record<string, string> = {};
      let tableIds: Record<string, string> = {};
      /** What the studio and its clients made or changed in 0.2.0. */
      const made = { receipt: "", client: 0 as Id, project: 0 as Id, proposal: 0 as Id, invoice: 0 as Id, invoiceNumber: "", note: 0 as Id };
      let before: Record<string, RawTable> = {};
      let beforeHttp: Record<string, Row[]> = {};
      let sampleBefore: { loaded: boolean; total: number; tables: { ref: string; count: number }[] } = { loaded: false, total: 0, tables: [] };
      let changedBefore: { ref: string; label: string | null; columns: string[] }[] = [];
      let handoverKey = "";

      /** What the studio keeps between Adminium's boots: its data directory, secret and database. */
      const studio = mkdtempSync(join(tmpdir(), `cp-update-${engine}-`));
      /** The Adminium versions the studio ran: the one the release was installed under, and the one it upgraded to. */
      const ran = { from: "", to: "" };

      const signIn = async () => {
        staff = new Caller(server.base, { origin: server.base });
        await staff.signIn(ADMIN.email, ADMIN.password);
        const connections = ok(await staff.get<{ connections: { id: string; name: string }[] }>("/api/v1/connections"));
        connectionId = connections.connections.find((c) => c.name === "northwind")!.id;
        return ok(await staff.get<{ version: string }>("/api/v1/healthz")).version;
      };

      beforeAll(async () => {
        server = await boot(engine as Engine, port, DEMO_START, { database: database(engine as Engine), adminium: FROM_ADMINIUM, keep: studio, nodeOptions: FROM_NODE_OPTIONS });
        ran.from = await signIn();
      }, 240_000);

      afterAll(async () => {
        await server?.stop();
        rmSync(studio, { recursive: true, force: true });
      });

      const learnTables = async () => {
        const schema = ok(await staff.get<{ model: { tables: { id: string; name: string }[] } }>(`/api/v1/connections/${connectionId}/schema`));
        tableIds = Object.fromEntries(Object.entries(real).map(([ref, name]) => [ref, schema.model.tables.find((t) => t.name === name)!.id]));
      };
      const data = (ref: string) => `/api/v1/data/${connectionId}/${encodeURIComponent(tableIds[ref]!)}`;
      /** Every row of one of the app's tables, as Adminium hands it out (unnormalised: what is compared). */
      const rows = async (ref: string): Promise<Row[]> => {
        const out: Row[] = [];
        for (let offset = 0; ; offset += 200) {
          const page = ok(await staff.get<{ data: Row[] }>(`${data(ref)}?limit=200&offset=${String(offset)}`)).data;
          out.push(...page);
          if (page.length < 200) return out.sort((a, b) => Number(a.id) - Number(b.id));
        }
      };
      const all = async () => Object.fromEntries(await Promise.all(Object.keys(real).map(async (ref) => [ref, await rows(ref)] as const)));
      const byNumber = (list: Row[], number: string) => list.find((r) => r["number"] === number)!;
      const raw = () => rawTables(engine as Engine, port, database(engine as Engine), prefix);
      const sample = async () => ok(await staff.get<{ loaded: boolean; total: number; tables: { ref: string; count: number }[] }>("/api/v1/apps/clients/sample-data"));
      // The labels of the released sample's payments, as its file names them.
      const samplePayments = (): string[] => {
        const bundle = JSON.parse(released!.files["seeds/clients.sample.json"]!.toString("utf8")) as { tables: { ref: string; rows: Record<string, unknown>[] }[] };
        return (bundle.tables.find((t) => t.ref === "payments")?.rows ?? []).map((row) => String(row["@label"]));
      };
      const surfaceConfig = async () => ok(await new Caller(server.base).get<{ publishableKey: string; publicKeys?: Record<string, string> }>("/apps/clients/customer/surface-config.json"));
      const guestOf = async () => new Caller(server.base, { authorization: `Bearer ${(await surfaceConfig()).publishableKey}`, origin: server.base });
      const proof = async (guest: Caller, purpose: "claim" | "write") => {
        const challenge = ok(await guest.get<{ data: { id: string; salt: string; difficulty: number } }>(`/api/v1/public/challenge?purpose=${purpose}`)).data;
        return { "x-adminium-proof": `${challenge.id}.${solve(challenge.salt, challenge.difficulty)}` };
      };
      /** A client signs in by the link Adminium emails them; their session's header. */
      const signInClient = async (guest: Caller, email: string) => {
        ok(await guest.post("/api/v1/public/claim/link", { email, lang: "en-US" }, await proof(guest, "claim")), 202);
        const mail = await until(async () => {
          const messages = (await (await fetch(`${server.sink}/messages`)).json()) as { to: string[]; text: string }[];
          return messages.find((m) => m.to.some((to) => to.includes(email)) && m.text.includes("/c#"));
        }, `${email}'s sign-in link`);
        const token = /\/c#([A-Za-z0-9_-]{43})/.exec(mail.text)![1]!;
        const session = ok(await guest.post<{ data: { session: string } }>("/api/v1/public/claim/link/verify", { token })).data;
        return { "x-adminium-public-session": session.session };
      };
      const refsOf = async (guest: Caller, as: Record<string, string> = {}) => ok(await guest.get<{ data: { refs: Refs } }>("/api/v1/public/config", as)).data.refs;

      // ── 0.2.0, released, at work ────────────────────────────────────────────

      it(`installs the RELEASED ${FROM} — the published tarball, byte for byte — with Invoices & Receipts`, async () => {
        const addOn = addOnBundle();
        ok(await staff.post(`/api/v1/add-ons/upload?expectedSha512=${encodeURIComponent(addOn.integrity)}`, addOn.buffer));
        const app = released!;
        const staged = await staff.post(`/api/v1/apps/upload?expectedSha512=${encodeURIComponent(app.integrity)}`, app.buffer);
        expect([200, 201], JSON.stringify(staged.body).slice(0, 800)).toContain(staged.status);
        const body = { key: app.key, version: app.version, connectionId };
        const plan = ok(await staff.post<{ plan: { installable: boolean; checksum: string } }>("/api/v1/apps/plan", body)).plan;
        expect(plan.installable).toBe(true);
        const installed = ok(
          await staff.post<{ schema: { created: string[] }; rules: { skipped: unknown[] }; outbox: { defined: boolean }; publicAccess: { keys: Record<string, string> } }>("/api/v1/apps/install", {
            ...body,
            planChecksum: plan.checksum,
          }),
        );
        const created = installed.schema.created;
        prefix = created.find((name) => name.endsWith("deliverable_versions"))!.slice(0, -"deliverable_versions".length);
        real = Object.fromEntries(created.map((name) => [name.slice(prefix.length), name]));
        const declared = (app.manifest["requiredSchema"] as { tables: { ref: string }[] }).tables.map((t) => t.ref);
        expect(Object.keys(real).sort()).toEqual([...declared].sort());
        expect(declared.filter((t) => NEW_TABLES.includes(t))).toEqual([]);
        await learnTables();
        ok(await staff.patch(`/api/v1/connections/${connectionId}`, { timezone: DEMO_ZONE, currency: DEMO_CURRENCY }));
        const values = Object.fromEntries(Object.entries(DEMO_SETTINGS).map(([name, value]) => [name.slice("invoices.".length), value]));
        ok(await staff.put("/api/v1/add-ons/invoices/settings", { values }));
        expect(JSON.stringify(installed.rules.skipped)).toBe("[]");
        expect(installed.outbox.defined).toBe(true);
        expect(Object.keys(installed.publicAccess.keys).sort()).toEqual(["customer", "handover"]);
        const apps = ok(await staff.get<{ apps: { key: string; version: string }[] }>("/api/v1/apps"));
        expect(apps.apps.find((a) => a.key === "clients")?.version).toBe(FROM);
      }, 180_000);

      it(`adds ${FROM}'s own sample at 10:00 on 28 July`, async () => {
        ok(await staff.post("/api/v1/apps/clients/sample-data"));
        await until(async () => ((await sample()).loaded ? true : undefined), "the sample to be added");
        sampleBefore = await sample();
        const bundle = JSON.parse(released!.files["seeds/clients.sample.json"]!.toString("utf8")) as { tables: { ref: string; rows: unknown[] }[] };
        expect(sampleBefore.tables.map((t) => t.ref).sort()).toEqual(bundle.tables.map((t) => t.ref).sort());
        expect(sampleBefore.tables.some((t) => NEW_TABLES.includes(t.ref))).toBe(false);
        expect(sampleBefore.total).toBe(bundle.tables.reduce((sum, t) => sum + t.rows.length, 0));
      }, 240_000);

      it(`lets the studio and its clients work in ${FROM}, through its own doors`, async () => {
        // A payment on a sample invoice, and a void of another.
        const invoices = await rows("invoices");
        const paid = ok(await staff.post<{ data: Row }>(data("payments"), { values: { document_id: byNumber(invoices, "INV-S2039").id, amount: "1000", method: "bank-transfer", paid_on: "2026-07-28" } }), 201).data;
        made.receipt = String(paid["number"]);
        ok(await staff.patch(`${data("invoices")}/${String(byNumber(invoices, "INV-S2040").id)}`, { values: { status: "void", void_reason: "Raised twice" } }));

        // A new client, their project, a proposal sent, and an invoice sent and part-paid.
        const client = ok(await staff.post<{ data: Row }>(data("clients"), { values: { company: "Harbour Lights", contact_name: "Hal Rigby", email: "hal@harbourlights.example", tax_rate: "8.5" } }), 201).data;
        const project = ok(await staff.post<{ data: Row }>(data("projects"), { values: { client_id: client.id, name: "Harbour signage" } }), 201).data;
        const proposal = ok(await staff.post<{ data: Row }>(data("proposals"), { values: { client_id: client.id, title: "Harbour signage", valid_until: "2026-08-28" } }), 201).data;
        ok(await staff.post(data("proposal_lines"), { values: { document_id: proposal.id, position: 1, description: "Sign family", qty: "1", rate: "1800" } }), 201);
        ok(await staff.patch(`${data("proposals")}/${String(proposal.id)}`, { values: { status: "sent" } }));
        const invoice = ok(await staff.post<{ data: Row }>(data("invoices"), { values: { client_id: client.id, project_id: project.id, title: "Harbour signage, deposit" } }), 201).data;
        ok(await staff.post(data("invoice_lines"), { values: { document_id: invoice.id, position: 1, description: "Deposit", qty: "1", rate: "900" } }), 201);
        const sent = ok(await staff.patch<{ data: Row }>(`${data("invoices")}/${String(invoice.id)}`, { values: { status: "sent" } })).data;
        ok(await staff.post(data("payments"), { values: { document_id: invoice.id, amount: "300", method: "bank-transfer", paid_on: "2026-07-28" } }), 201);
        Object.assign(made, { client: client.id, project: project.id, proposal: proposal.id, invoice: invoice.id, invoiceNumber: String(sent["number"]) });
        const held = (await rows("invoices")).find((i) => i.id === invoice.id)!;
        expect([Number(held["total"]), Number(held["paid"]), Number(held["balance"])]).toEqual([976.5, 300, 676.5]);

        // Cleo signs in by an emailed link and accepts the proposal still out to her.
        ok(await staff.put("/api/v1/public-api", { enabled: true }));
        ok(await staff.put("/api/v1/settings/email", { publicOrigin: server.base }));
        const guest = await guestOf();
        const cleo = await signInClient(guest, CLEO.email);
        const refs = await refsOf(guest, cleo);
        const accept = Object.entries(refs).find(([ref, r]) => ref.startsWith(real["proposals"]!) && r.writable.includes("status") && r.writable.includes("signed_name") && !r.writable.includes("decline_note"))![0];
        const quote = byNumber(await rows("proposals"), "QUO-S1142");
        const accepted = ok(await guest.patch<{ data: Row }>(`/api/v1/public/records/${accept}/${String(quote.id)}`, { values: { status: "accepted", signed_name: CLEO.name } }, cleo)).data;
        expect(accepted["fingerprint"]).toMatch(/^[0-9a-f]{64}$/);

        // Amara signs in and leaves a note on the work waiting for her.
        const amara = await signInClient(guest, AMARA.email);
        const seen = Object.entries(refs).find(([ref, r]) => ref.startsWith(real["deliverables"]!) && r.actions.includes("read"))![0];
        const hers = ok(await guest.get<{ data: Row[] }>(`/api/v1/public/records/${seen}`, amara)).data;
        expect(hers.length).toBeGreaterThan(0);
        const noteDoor = Object.entries(refs).find(([ref, r]) => ref.startsWith(real["deliverable_notes"]!) && r.actions.includes("create"))![0];
        ok(await guest.post(`/api/v1/public/records/${noteDoor}`, { values: { deliverable_id: hers[0]!.id, body: "Could the mark sit a touch higher?" } }, amara), 201);
        made.note = (await rows("deliverable_notes")).find((n) => n["body"] === "Could the mark sit a touch higher?")!.id;

        // The handover link's own key opens the handover side.
        handoverKey = (await surfaceConfig()).publicKeys?.["handover"] ?? "";
        expect(handoverKey).not.toBe("");
        expect((await new Caller(server.base, { authorization: `Bearer ${handoverKey}`, origin: server.base }).get("/api/v1/public/config")).status).toBe(200);

        // The outbox wrote about it all; every message settles, and the void's reminders are skipped at the next scan.
        const voided = byNumber(await rows("invoices"), "INV-S2040");
        await until(
          async () => {
            const messages = await rows("messages");
            const rungs = messages.filter((m) => String(m["invoice_id"]) === String(voided.id) && String(m["kind"]).startsWith("invoice-rung-"));
            const moving = messages.filter((m) => ["queued", "sending"].includes(String(m["status"])));
            return rungs.length === 3 && rungs.every((m) => m["status"] === "skipped") && moving.length === 0 ? true : undefined;
          },
          "the outbox to settle and the void invoice's reminders to be skipped",
          180_000,
        );
        // Among them, the ones about what the studio made here: its proposal sent, its invoice sent and the payment's receipt.
        const about = (await rows("messages")).filter((m) => m["proposal_id"] === made.proposal || m["invoice_id"] === made.invoice).map((m) => String(m["kind"]));
        expect(about).toEqual(expect.arrayContaining(["proposal-sent", "invoice-sent", "payment-receipt"]));
      }, 300_000);

      // ── the emails 0.2.0 wrote, and Adminium upgraded under it ─────────────

      /** Fern's invoices, each with its `invoice-sent` email as it settled, and the Adminium it was sent under. */
      const fern = { client: 0 as Id, invoices: [] as { id: Id; number: string; message: Id; status: string; error: string | null; under: string }[] };
      const messageOf = async (id: Id) => (await rows("messages")).find((m) => m.id === id)!;
      /** Fern is sent an invoice; its email is made at the send, and settles as the outbox sends it. */
      const invoiceFern = async (title: string, under: string) => {
        if (fern.client === 0) {
          fern.client = ok(await staff.post<{ data: Row }>(data("clients"), { values: { company: FERN.company, contact_name: FERN.name, email: FERN.email } }), 201).data.id;
        }
        const invoice = ok(await staff.post<{ data: Row }>(data("invoices"), { values: { client_id: fern.client, title, terms: "net7" } }), 201).data;
        ok(await staff.post(data("invoice_lines"), { values: { document_id: invoice.id, position: 1, description: "Letterpress run", qty: "1", rate: "240" } }), 201);
        const sent = ok(await staff.patch<{ data: Row }>(`${data("invoices")}/${String(invoice.id)}`, { values: { status: "sent" } })).data;
        const message = await until(
          async () => (await rows("messages")).find((m) => m["invoice_id"] === invoice.id && m["kind"] === "invoice-sent" && ["sent", "failed", "skipped"].includes(String(m["status"]))),
          `the email about ${title}`,
          180_000,
        );
        const settled = { id: invoice.id, number: String(sent["number"]), message: message.id, status: String(message["status"]), error: message["error"] === null ? null : String(message["error"]), under };
        console.info(`[0.2.0's invoice email under Adminium ${under}, ${engine}] ${JSON.stringify(settled)}`);
        fern.invoices.push(settled);
        return settled;
      };

      it(`marks failed, at send, ${FROM}'s invoice email under the Adminium it was released for: its words ask the due date for a time's form`, async () => {
        /*
         * 0.2.0 writes `{{invoice.due_on.date}}`; a date column is filled as
         * `{{invoice.due_on}}` (and `.day_month`, `.days_since`), `.date` is a
         * time's. So the email is not sent: marked failed, naming the variable.
         */
        const settled = await invoiceFern("Letterpress, before the upgrade", ran.from);
        expect([settled.status, settled.error]).toEqual(["failed", expect.stringContaining("{{invoice.due_on.date}}")]);
        expect((await (await fetch(`${server.sink}/messages`)).json()) as { to: string[] }[]).not.toContainEqual(expect.objectContaining({ to: [FERN.email] }));
      }, 240_000);

      it("upgrades Adminium in place to the one this build needs, on the same data, the app still at its release", async () => {
        const plan = async () => ok(await staff.post<{ changed: { ref: string; label: string | null; columns: string[] }[] }>("/api/v1/apps/clients/sample-data/remove-plan")).changed;
        const key = (c: { ref: string; label: string | null; columns: string[] }) => `${c.ref}|${String(c.label)}|${[...c.columns].sort().join(",")}`;
        const changedUnder = (await plan()).map(key);
        const rawUnder = await raw();
        // Stopped, and the next Adminium started on what the studio keeps, its clock running on.
        const at = server.now();
        await server.stop();
        server = await boot(engine as Engine, port, at, { database: database(engine as Engine), keep: studio });
        ran.to = await signIn();
        console.info(`[upgrade, ${engine}] Adminium ${ran.from} → ${ran.to}`);
        expect(ran.to).not.toBe(ran.from);
        const apps = ok(await staff.get<{ apps: { key: string; version: string; connectionId: string }[] }>("/api/v1/apps"));
        expect(apps.apps.filter((a) => a.key === "clients").map((a) => [a.version, a.connectionId])).toEqual([[FROM, connectionId]]);
        // The upgrade itself writes nothing into the app's tables.
        expect(await raw()).toEqual(rawUnder);
        /*
         * Adminium 0.3.3 remembered a sample row's date column as it read it
         * then: on Postgres and MySQL, the server's midnight, which is the day
         * before east of UTC. The upgrade reads dates as days, and still
         * measures those rows the way they were remembered, so none of them
         * reads as changed and a removal still takes them all.
         */
        const newly = (await plan()).filter((c) => !changedUnder.includes(key(c)));
        expect(newly).toEqual([]);
      }, 300_000);

      it(`marks failed ${FROM}'s invoice email made after the upgrade, on every engine: the app's words are still ${FROM}'s`, async () => {
        const settled = await invoiceFern("Letterpress, after the upgrade", ran.to);
        expect([settled.status, settled.error]).toEqual(["failed", expect.stringContaining("{{invoice.due_on.date}}")]);
      }, 240_000);

      it("reads every table of the app, straight from the database and over HTTP, once nothing is moving", async () => {
        // Still: two reads a few seconds apart agree (no job is still at a row).
        await until(
          async () => {
            const a = await raw();
            await new Promise((resolve) => setTimeout(resolve, 3_000));
            const b = await raw();
            return JSON.stringify(a) === JSON.stringify(b) ? (before = b) : undefined;
          },
          "the database to be still",
          120_000,
        );
        beforeHttp = await all();
        expect(Object.keys(before).sort()).toEqual([...Object.values(real), `${prefix}sample_data`].sort());
        // The sample rows the studio and its clients changed: what a removal would keep, before any update.
        changedBefore = ok(await staff.post<{ changed: { ref: string; label: string | null; columns: string[] }[] }>("/api/v1/apps/clients/sample-data/remove-plan")).changed;
        expect(changedBefore.filter((c) => c.ref === "invoice_lines")).toEqual([]);
        expect(changedBefore.length).toBeGreaterThan(0);
      }, 180_000);

      // ── the update ──────────────────────────────────────────────────────────

      let plan: {
        installable: boolean;
        checksum: string;
        problems: unknown[];
        tables: { ref: string; table: string; class: string; action: string; edits: { kind: string; column: string; values?: string[] }[]; blocked: unknown[]; renameExistingTo?: string }[];
        addOns?: { key: string; action: string | null }[];
      };

      it(`plans the update to ${TO}: new tables and new columns, nothing dropped, renamed or rewritten`, async () => {
        const app = appBundle();
        const staged = await staff.post(`/api/v1/apps/upload?expectedSha512=${encodeURIComponent(app.integrity)}`, app.buffer);
        expect([200, 201], JSON.stringify(staged.body).slice(0, 800)).toContain(staged.status);
        plan = ok(await staff.post<{ plan: typeof plan }>("/api/v1/apps/plan", { key: app.key, version: app.version, connectionId })).plan;
        // The plan, shown as the operator's check step lists it.
        console.info(
          `[update plan, ${engine}] ` +
            JSON.stringify({
              installable: plan.installable,
              problems: plan.problems,
              changed: plan.tables.filter((t) => t.action !== "reuse" || t.edits.length > 0 || t.blocked.length > 0).map((t) => ({ ref: t.ref, table: t.table, class: t.class, action: t.action, edits: t.edits, blocked: t.blocked })),
              reusedUntouched: plan.tables.filter((t) => t.action === "reuse" && t.edits.length === 0 && t.blocked.length === 0).map((t) => t.ref),
              addOns: plan.addOns?.map((a) => ({ key: a.key, action: a.action })),
            }),
        );
        expect([plan.installable, plan.problems]).toEqual([true, []]);
        const byRef = Object.fromEntries(plan.tables.map((t) => [t.ref, t]));
        expect(Object.keys(byRef).sort()).toEqual(TABLES.map((t) => t.ref).sort());
        for (const ref of NEW_TABLES) expect([ref, byRef[ref]!.action, byRef[ref]!.table, byRef[ref]!.class]).toEqual([ref, "create", `${prefix}${ref}`, "new"]);
        for (const [ref, table] of Object.entries(real)) {
          const planned = byRef[ref]!;
          // The app's own table, kept where it is, under its name.
          expect([ref, planned.action, planned.class, planned.table, planned.renameExistingTo, planned.blocked]).toEqual([ref, "reuse", "own-leftover", table, undefined, []]);
          // Only additions: a column added, an enum given a value; never a column changed in type or width.
          const adds = planned.edits.filter((e) => e.kind === "add-column").map((e) => e.column).sort();
          expect([ref, adds]).toEqual([ref, NEW_COLUMNS[ref] ?? []]);
          const values = Object.fromEntries(planned.edits.filter((e) => e.kind === "enum-values").map((e) => [e.column, e.values]));
          expect([ref, values]).toEqual([ref, NEW_ENUM_VALUES[ref] ?? {}]);
          expect([ref, planned.edits.filter((e) => !["add-column", "enum-values"].includes(e.kind))]).toEqual([ref, []]);
        }
        // Invoices & Receipts is already there, at a version the new release takes: nothing to do.
        expect(plan.addOns?.find((a) => a.key === "invoices")?.action ?? null).toBeNull();
      }, 120_000);

      let updated: {
        app: Record<string, unknown> & { version: string; schema?: { created: string[]; reused: string[] }; rules?: { skipped: unknown[] }; outbox?: { templates: { written: string[]; kept: string[]; skipped: unknown[] } } };
        from: string;
        to: string;
        pruned: string[];
      };

      it(`updates in place to ${TO}, as planned, allowing the public access it adds`, async () => {
        // The operator ticks "Allow this public access", the clients' wider read of a payment and the refund right a
        // studio manager gains: through the API,
        // what a version adds is given only when asked.
        updated = ok(await staff.post<typeof updated>("/api/v1/apps/clients/update", { planChecksum: plan.checksum, publicAccess: true, publicWider: true, roleGrants: true }));
        const reply = updated.app;
        console.info(
          `[update reply, ${engine}] ` +
            JSON.stringify({ from: updated.from, to: updated.to, pruned: updated.pruned, schema: reply.schema, rulesSkipped: reply.rules?.skipped, publicAccess: reply["publicAccess"], pages: reply["pages"] }),
        );
        expect([updated.from, updated.to, reply.version]).toEqual([FROM, TO, TO]);
        expect(updated.pruned).toEqual([FROM]);
        expect([...(reply.schema?.created ?? [])].sort()).toEqual(NEW_TABLES.map((t) => `${prefix}${t}`));
        expect([...(reply.schema?.reused ?? [])].sort()).toEqual(Object.values(real).sort());
        expect(JSON.stringify(reply.rules?.skipped ?? [])).toBe("[]");
        const apps = ok(await staff.get<{ apps: { key: string; version: string }[] }>("/api/v1/apps"));
        expect(apps.apps.find((a) => a.key === "clients")?.version).toBe(TO);
        for (const ref of NEW_TABLES) real[ref] = `${prefix}${ref}`;
        await learnTables();
      }, 180_000);

      /** Each column whose declaration the update changed, `table.column: before → after`. */
      let redeclared: string[] = [];
      /** The indexes, foreign keys and checks each table lost and gained. */
      const constraintsMoved: Record<string, { gone: string[]; came: string[] }> = {};

      it("keeps every row that was there, byte for byte, and every column as it was — but for what the plan adds", async () => {
        const after = await raw();
        const added: Record<string, string[]> = {};
        redeclared = [];
        for (const [name, was] of Object.entries(before)) {
          const now = after[name];
          expect(now, `${name} is still there`).toBeDefined();
          expect([name, now!.key]).toEqual([name, was.key]);
          added[name] = Object.keys(now!.columns).filter((c) => !(c in was.columns)).sort();
          for (const [column, declared] of Object.entries(was.columns)) {
            expect(now!.columns[column], `${name}.${column} is still there`).toBeDefined();
            if (now!.columns[column] !== declared) redeclared.push(`${name}.${column}: ${declared} → ${now!.columns[column]!}`);
          }
          // Every row: the same key, the same values as the engine spells them, in the same order.
          expect([name, now!.rows.length]).toEqual([name, was.rows.length]);
          const kept = now!.rows.map((row) => Object.fromEntries(Object.keys(was.columns).map((c) => [c, row[c]])));
          expect(kept, `the rows of ${name}`).toEqual(was.rows);
          // A column the update adds holds nothing on a row that was there — but what a payment kept and was refunded,
          // worked out for it, and a yes/no plan 84 adds, which every row takes as no (its default).
          for (const column of added[name]!) {
            const filled = name === `${prefix}payments` ? FILLED_ON_PAYMENTS[column] : FILLED_NO.includes(column) ? () => 0 : undefined;
            if (filled === undefined) expect([name, column, now!.rows.filter((row) => row[column] !== null).length]).toEqual([name, column, 0]);
            else for (const row of now!.rows) expect([name, column, row["id"], yesNo(row[column])]).toEqual([name, column, row["id"], filled(row)]);
          }
        }
        console.info(`[redeclared, ${engine}] ${JSON.stringify(redeclared)}`);
        // Indexes, foreign keys and checks: every one there is still there, but an enum's check, which takes the new value.
        for (const [name, was] of Object.entries(before)) {
          const now = after[name]!.constraints;
          const gone = was.constraints.filter((c) => !now.includes(c));
          const came = now.filter((c) => !was.constraints.includes(c));
          if (gone.length + came.length > 0) console.info(`[constraints, ${engine}, ${name}] gone ${JSON.stringify(gone)} came ${JSON.stringify(came)}`);
          constraintsMoved[name] = { gone, came };
          // Nothing goes but a check the rebuild spells again (SQLite writes its keywords in capitals), or an
          // enum's check, replaced by one naming every old value, in order, and then the new one.
          const valuesOf = (c: string) => [...c.matchAll(/'([a-z0-9-]+)\\?'/g)].map((m) => m[1]!);
          const widenedBy = name === `${prefix}messages` ? NEW_ENUM_VALUES["messages"]!["kind"]! : name === `${prefix}payments` ? NEW_ENUM_VALUES["payments"]!["method"]! : null;
          for (const c of gone) {
            const same = came.some((d) => d.toLowerCase() === c.toLowerCase());
            const widened = widenedBy !== null && came.some((d) => JSON.stringify(valuesOf(d)) === JSON.stringify([...valuesOf(c), ...widenedBy]));
            expect([name, c, same || widened]).toEqual([name, c, true]);
          }
          // New: the line's two links (each unique), and the online payment's reference (unique, so a payment is never written twice).
          if (name === `${prefix}payments`) {
            // Every one it gains beyond the widened check is the reference's uniqueness (Postgres says it twice: the index and the constraint).
            const beyond = came.filter((c) => !gone.some((g) => JSON.stringify([...valuesOf(g), ...widenedBy!]) === JSON.stringify(valuesOf(c))));
            expect([name, beyond.length > 0, beyond.every((c) => c.includes("payment_ref"))]).toEqual([name, true, true]);
          }
          // The outbox gains its two plan 84 links (a terms version, a cancellation): their keys and indexes, nothing else.
          else if (name === `${prefix}messages`) {
            const beyond = came.filter((c) => !gone.some((g) => g.toLowerCase() === c.toLowerCase() || JSON.stringify([...valuesOf(g), ...widenedBy!]) === JSON.stringify(valuesOf(c))));
            expect([name, beyond.every((c) => /terms_version_id|withdrawal_id/.test(c))]).toEqual([name, true]);
          } else expect([name, came.length - gone.length]).toEqual([name, name === `${prefix}invoice_lines` ? came.length : 0]);
        }
        // Only the columns the plan said.
        expect(Object.fromEntries(Object.entries(added).filter(([, list]) => list.length > 0))).toEqual(Object.fromEntries(Object.entries(NEW_COLUMNS).map(([ref, list]) => [`${prefix}${ref}`, list])));
        // A declaration changes only where the plan gives an enum a value (and SQLite's pinned default, below).
        const enumColumns = Object.entries(NEW_ENUM_VALUES).flatMap(([ref, columns]) => Object.keys(columns).map((column) => `${prefix}${ref}.${column}`));
        const sqliteDefault = `${prefix}messages.status`;
        for (const line of redeclared) {
          const column = line.slice(0, line.indexOf(":"));
          if (engine === "sqlite" && column === sqliteDefault) continue;
          expect(enumColumns, line).toContain(column);
        }
        // And over HTTP: every row Adminium hands out is the one it handed out before.
        const nowHttp = await all();
        for (const [ref, list] of Object.entries(beforeHttp)) {
          const extra = NEW_COLUMNS[ref] ?? [];
          const trimmed = nowHttp[ref]!.map((row) => Object.fromEntries(Object.entries(row).filter(([column]) => !extra.includes(column))));
          // A yes/no: SQLite answered 1 or 0 until the update marked the column, and answers true or false since.
          const bools = yesNoColumns(ref);
          const said = (rows: Row[]) => rows.map((row) => Object.fromEntries(Object.entries(row).map(([column, value]) => [column, bools.includes(column) && (value === 1 || value === 0) ? value === 1 : value])));
          expect(said(trimmed as Row[]), `${ref} over HTTP`).toEqual(said(list));
        }
        // The new tables, with the manifest's columns, and nothing in them.
        for (const ref of NEW_TABLES) {
          const table = after[`${prefix}${ref}`];
          expect(table, `${prefix}${ref} exists`).toBeDefined();
          expect([ref, Object.keys(table!.columns).sort()]).toEqual([ref, TABLES.find((t) => t.ref === ref)!.columns.map((c) => c.ref).sort()]);
          expect([ref, table!.rows.length]).toEqual([ref, 0]);
        }
      }, 120_000);

      it("keeps the text defaults of a table the update rebuilds", async () => {
        /*
         * `messages.kind` gains `new-enquiry`, which SQLite can only take by
         * rebuilding the table. The rebuild declares `status DEFAULT 'queued'`
         * as it was, never quoted a second time: a row inserted past Adminium
         * without a status would otherwise read `'queued'`, quotes and all.
         * Nothing is redeclared, on any engine.
         */
        expect(redeclared).toEqual([]);
      });

      it("adds the new record pages, and grants the new tables to Studio and Studio manager exactly as the manifest says", async () => {
        const pages = ok(await staff.get<{ data: { slug: string }[] }>("/api/v1/pages")).data;
        const slugs = new Set(pages.map((p) => p.slug));
        for (const page of PAGE_REFS) expect([page, slugs.has(page)]).toEqual([page, true]);
        const had = (released!.manifest["pages"] as { ref: string }[]).map((p) => p.ref);
        expect(PAGE_REFS.filter((page) => !had.includes(page)).sort()).toEqual(NEW_PAGES);
        expect((updated.app["pages"] as { created: string[] }).created.sort()).toEqual(NEW_PAGES);
        const roles = ok(await staff.get<{ roles: { id: string; slug: string }[] }>("/api/v1/roles")).roles;
        for (const role of ROLES) {
          const held = roles.find((r) => r.slug === `clients-${role.key}`)!;
          expect(held, role.key).toBeDefined();
          const grants = ok(await staff.get<{ grants: string[] }>(`/api/v1/roles/${held.id}/permissions`)).grants;
          // Every table the manifest names, old and new: the role holds exactly the actions it grants there.
          for (const table of TABLES.map((t) => t.ref)) {
            const want = role.permissions.filter((p) => p.startsWith(`table:@${table}:`)).map((p) => p.split(":")[2]!).sort();
            const have = grants.filter((g) => g.startsWith(`table:${connectionId}:`) && g.slice(0, g.lastIndexOf(":")).endsWith(`:${tableIds[table]!}`)).map((g) => g.split(":").pop()!).sort();
            expect([role.key, table, have]).toEqual([role.key, table, want]);
          }
          for (const page of NEW_PAGES) {
            const want = role.permissions.filter((p) => p.startsWith(`page:@${page}:`)).length;
            expect([role.key, page, want > 0]).toEqual([role.key, page, true]);
          }
        }
      }, 120_000);

      it("tells the studio of a web enquiry through the outbox's new kind, `new-enquiry`", async () => {
        const settings = (await rows("settings"))[0]!;
        const studio = "desk@studio-update.net";
        ok(await staff.patch(`${data("settings")}/${String(settings.id)}`, { values: { notify_enquiry: true, reply_to: studio } }));
        // The new length rule on `enquiries.body` holds.
        const long = await staff.post(data("enquiries"), { values: { name: "Too Long", email: "long@ventoandsons.example", body: "x".repeat(4001), source: "web" } });
        expect([long.status, Object.keys((long.details["fields"] ?? {}) as object)]).toEqual([422, ["body"]]);
        const enquiry = ok(await staff.post<{ data: Row }>(data("enquiries"), { values: { name: "Rosa Vento", email: "rosa.update@ventoandsons.example", business: "Vento & Sons", body: "A sign, and a name people can find.", source: "web" } }), 201).data;
        const notice = await until(async () => (await rows("messages")).find((m) => m["kind"] === "new-enquiry" && ["sent", "failed", "skipped"].includes(String(m["status"]))), "the new-enquiry notice", 150_000);
        expect(notice).toMatchObject({ enquiry_id: enquiry.id, to: studio, status: "sent" });
        const mail = await until(async () => {
          const messages = (await (await fetch(`${server.sink}/messages`)).json()) as { to: string[]; subject: string }[];
          return messages.find((m) => m.to.some((to) => to.includes(studio)));
        }, "the studio's notice");
        expect(mail.subject).toBe("A new enquiry from Rosa Vento");
      }, 240_000);

      it("gives the app's live guest key the new public enquiry door, which takes an enquiry behind the human check", async () => {
        /*
         * The update saves the new endpoint and grants it to the guest key the
         * install made at 0.2.0 (the operator allowed the public access it
         * adds, `publicAccess: true`). So the studio's enquiry form answers on an
         * updated install as on a fresh one (`contract.test.ts`): the door is
         * in the guest config, refused without the human check, and takes an
         * enquiry with it.
         */
        expect((updated.app["publicAccess"] as { endpoints: string[] }).endpoints).toContain(real["enquiries"]);
        // …and "Cancel a contract" (plan 84), granted the same way.
        expect((updated.app["publicAccess"] as { granted?: Record<string, string[]> }).granted).toEqual({ customer: [real["enquiries"], real["withdrawals"]] });
        const guest = await guestOf();
        const refs = await refsOf(guest);
        const [door, entry] = Object.entries(refs).find(([ref, r]) => ref.startsWith(real["enquiries"]!) && r.writable.includes("body"))!;
        expect([entry.actions, entry.expose]).toEqual([["create"], ["received_at"]]);
        const form = { name: "Rosa Vento", email: "rosa.door@ventoandsons.example", business: "Vento & Sons", body: "A sign, and a name people can find." };
        const unproved = await guest.post(`/api/v1/public/records/${door}`, { values: form });
        expect(unproved.status).toBeGreaterThanOrEqual(400);
        const sent = await guest.post(`/api/v1/public/records/${door}`, { values: form }, await proof(guest, "write"));
        expect(sent.status).toBe(201);
        expect((await rows("enquiries")).some((e) => e["email"] === form.email)).toBe(true);
      }, 120_000);

      it("keeps the handover link's own key: every handover link the studio sent before the update still opens", async () => {
        /*
         * `publicKeys: { handover: {} }` is a key a shared link opens by its
         * token, with no staff binding. The new version still declares it, so
         * the update keeps it as it is: the same key, live, opening the
         * handover side.
         */
        expect((await surfaceConfig()).publicKeys?.["handover"]).toBe(handoverKey);
        const handover = new Caller(server.base, { authorization: `Bearer ${handoverKey}`, origin: server.base });
        expect((await handover.get("/api/v1/public/config")).status).toBe(200);
      }, 60_000);

      it(`sends ${FROM}'s failed emails in ${TO}'s words once they are queued again — never on their own`, async () => {
        /*
         * The update writes the app's email words afresh (those nobody edited:
         * an edited one would be kept, and fail as before). A message already
         * marked failed stays failed: nothing sends it again by itself. Queued
         * again by a person, it is written at its send from the words the
         * store holds now, so it goes, the due date named.
         */
        expect(updated.app.outbox?.templates.kept).toEqual([]);
        expect(updated.app.outbox?.templates.written).toContain("clients-invoice-sent/en_US");
        await new Promise((resolve) => setTimeout(resolve, 5_000));
        for (const invoice of fern.invoices) {
          const message = await messageOf(invoice.message);
          expect([invoice.number, message["status"], message["error"]]).toEqual([invoice.number, "failed", invoice.error]);
        }
        const inbox = async () => ((await (await fetch(`${server.sink}/messages`)).json()) as { to: string[]; subject: string; text: string }[]).filter((m) => m.to.includes(FERN.email));
        expect(await inbox()).toEqual([]);
        for (const invoice of fern.invoices) {
          ok(await staff.patch(`${data("messages")}/${String(invoice.message)}`, { values: { status: "queued" } }));
          const message = await until(async () => {
            const now = await messageOf(invoice.message);
            return ["sent", "failed", "skipped"].includes(String(now["status"])) ? now : undefined;
          }, `${invoice.number}'s email, queued again`, 180_000);
          expect([invoice.number, message["status"], message["error"]]).toEqual([invoice.number, "sent", null]);
          const mail = await until(async () => (await inbox()).find((m) => m.subject.includes(invoice.number)), `${invoice.number}'s email in the sink`);
          // The due date, as the words name a day: never a blank, never another day.
          const due = String((await rows("invoices")).find((i) => i.id === invoice.id)!["due_on"]);
          expect(due).toMatch(/^\d{4}-\d{2}-\d{2}$/);
          const [y, m, d] = due.split("-").map(Number) as [number, number, number];
          const named = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d, 12)));
          console.info(`[${FROM}'s email queued again, ${engine}] ${invoice.number} due ${due}: ${mail.subject} / ${mail.text.replace(/\s+/g, " ").slice(0, 400)}`);
          expect([invoice.number, mail.text.includes(named)]).toEqual([invoice.number, true]);
        }
      }, 400_000);

      it(`settles money on the invoices made in ${FROM}, and refuses an overpayment`, async () => {
        const pay = (id: Id, amount: string) => staff.post<{ data: Row }>(data("payments"), { values: { document_id: id, amount, method: "bank-transfer", paid_on: "2026-07-28" } });
        ok(await pay(made.invoice, "176.50"), 201);
        const harbour = (await rows("invoices")).find((i) => i.id === made.invoice)!;
        expect([Number(harbour["paid"]), Number(harbour["balance"])]).toEqual([476.5, 500]);
        ok(await pay(byNumber(await rows("invoices"), "INV-S2039").id, "621"), 201);
        const settled = byNumber(await rows("invoices"), "INV-S2039");
        expect([Number(settled["paid"]), Number(settled["balance"])]).toEqual([Number(settled["total"]), 0]);
        const over = await pay(made.invoice, "600");
        expect([over.status, over.code, Number(over.details["balance"])]).toEqual([409, "BALANCE_EXCEEDED", 500]);
        // Hours logged against the project made in 0.2.0: Adminium's formula counts them.
        const nadia = (await rows("people")).find((p) => p["name"] === "Nadia Cole")!.id;
        const entry = ok(await staff.post<{ data: Row }>(data("time_entries"), { values: { project_id: made.project, person_id: nadia, date: "2026-07-28", logged_hours: "2" } }), 201).data;
        expect([Number(entry["hours"]), entry["client_id"]]).toEqual([2, made.client]);
      }, 120_000);

      it("keeps a link column's one-of-a-kind rule when the update adds it: the same hours never go on two lines", async () => {
        /*
         * `invoice_lines.time_entry_id` / `expense_id` are `unique: true` (one
         * line per entry, per purchase — what stops the same hours being billed
         * twice). The update adds them with the rule, as a fresh install makes
         * them (`contract.test.ts`): the second line is refused, 409
         * UNIQUE_VIOLATION.
         */
        const entry = (await rows("time_entries")).find((e) => e["project_id"] === made.project)!;
        const draft = ok(await staff.post<{ data: Row }>(data("invoices"), { values: { client_id: made.client, title: "Time, after the update" } }), 201).data;
        ok(await staff.post(data("invoice_lines"), { values: { document_id: draft.id, description: "Signage time", qty: "2", rate: "125", time_entry_id: entry.id } }), 201);
        const again = await staff.post(data("invoice_lines"), { values: { document_id: draft.id, description: "Again", qty: "1", rate: "1", time_entry_id: entry.id } });
        expect([again.status, again.code]).toEqual([409, "UNIQUE_VIOLATION"]);
        // The schema says so: each link column came with its foreign key and its one-of-a-kind rule.
        const came = constraintsMoved[`${prefix}invoice_lines`]!.came;
        console.info(`[invoice_lines constraints came, ${engine}] ${JSON.stringify(came)}`);
        expect(came.filter((c) => /time_entry_id|expense_id/.test(c) && /unique/i.test(c)).length).toBeGreaterThanOrEqual(2);
        expect(came.filter((c) => /time_entry_id|expense_id/.test(c) && /fk|FOREIGN KEY/i.test(c))).toHaveLength(2);
        expect((await rows("invoice_lines")).filter((l) => l["time_entry_id"] === entry.id)).toHaveLength(1);
      }, 60_000);

      it("keeps the hours a line bills on the updated install, and lets a void invoice's line let go of them to be billed again", async () => {
        /*
         * The invoice's states come with the update: while a line of an
         * invoice that is not void carries an entry, its hours, day and
         * project stay as billed, whichever door writes; once the invoice is
         * void its line may empty the link (and nothing else), and the hours
         * go on another invoice, kept again there.
         */
        const entry = (await rows("time_entries")).find((e) => e["project_id"] === made.project)!;
        const line = (await rows("invoice_lines")).find((l) => l["time_entry_id"] === entry.id)!;
        const kept = await staff.patch(`${data("time_entries")}/${String(entry.id)}`, { values: { logged_hours: "5" } });
        // The refusal names the lines' table by its own name.
        expect([kept.status, kept.code, kept.details["linkedFrom"]]).toEqual([409, "RECORD_LOCKED", `${prefix}invoice_lines`]);
        ok(await staff.patch(`${data("invoices")}/${String(line["document_id"])}`, { values: { status: "void", void_reason: "Raised in error" } }));
        const figures = await staff.patch(`${data("invoice_lines")}/${String(line.id)}`, { values: { qty: "1" } });
        expect([figures.status, figures.code]).toEqual([409, "RECORD_LOCKED"]);
        ok(await staff.patch(`${data("invoice_lines")}/${String(line.id)}`, { values: { time_entry_id: null } }));
        const draft = ok(await staff.post<{ data: Row }>(data("invoices"), { values: { client_id: made.client, title: "Time, billed again" } }), 201).data;
        ok(await staff.post(data("invoice_lines"), { values: { document_id: draft.id, description: "Signage time", qty: "2", rate: "125", time_entry_id: entry.id } }), 201);
        const keptAgain = await staff.patch(`${data("time_entries")}/${String(entry.id)}`, { values: { logged_hours: "5" } });
        expect([keptAgain.status, keptAgain.code]).toEqual([409, "RECORD_LOCKED"]);
      }, 60_000);

      // ── the sample, after the update ────────────────────────────────────────

      it(`leaves the sample as ${FROM} added it: the update adds no sample rows, and adding it again is refused and writes nothing`, async () => {
        const now = await sample();
        expect(now).toEqual(sampleBefore);
        const job = ok(await staff.post<{ jobId: string }>("/api/v1/apps/clients/sample-data")).jobId;
        const done = await until(
          async () => {
            const view = ok(await staff.get<{ data: { status: string; lastError: string | null } }>(`/api/v1/jobs/${job}`)).data;
            return ["succeeded", "failed", "cancelled"].includes(view.status) ? view : undefined;
          },
          "the second add to finish",
          60_000,
        );
        expect([done.status, done.lastError]).toEqual(["failed", expect.stringContaining("already has its sample data")]);
        expect(await sample()).toEqual(sampleBefore);
        // The back office holds only what the studio made after the update: one hour entry, one line pair.
        const counts = Object.fromEntries(Object.entries(await raw()).map(([name, t]) => [name.slice(prefix.length), t.rows.length]));
        expect([counts["suppliers"], counts["expenses"], counts["running_costs"], counts["events"], counts["time_entries"]]).toEqual([0, 0, 0, 0, 1]);
      }, 120_000);

      it("counts a sample row the update only widened as unchanged: what a removal keeps is the studio's own edits", async () => {
        /*
         * A sample row's hashes (`<prefix>sample_data.row_hash/col_hashes`) are
         * of the columns it had when added. A column the update added, still
         * empty, is not a change: were it one, every sample invoice line would
         * read "changed", and a removal that keeps changed rows (the default)
         * would keep them, and every invoice, project and client they point at.
         */
        const plan = ok(await staff.post<{ changed: { ref: string; label: string | null; columns: string[] }[] }>("/api/v1/apps/clients/sample-data/remove-plan"));
        expect(plan.changed.filter((c) => c.ref === "invoice_lines")).toEqual([]);
        const key = (c: { ref: string; label: string | null; columns: string[] }) => `${c.ref}|${String(c.label)}|${[...c.columns].sort().join(",")}`;
        // The studio's own edits since the snapshot: the settings the new-enquiry test switched on. And, through the engine
        // gap below, each sample payment's `net_amount` and nothing else of it: the column the update added and worked out.
        expect(plan.changed.map(key).sort()).toEqual(
          [...changedBefore.map(key), "settings|studio|notify_enquiry,reply_to", ...samplePayments().map((label) => `payments|${label}|net_amount`)].sort(),
        );
      }, 60_000);

      // KNOWN ENGINE GAP, kept failing on purpose until the engine closes it. An update that adds a worked-out column (here
      // the payments' `net_amount`, what is kept after refunds) fills it on every row already there; the sample's ledger
      // counts a column it never hashed as unchanged only while it is empty or holds its default, so every sample payment
      // reads as changed, and a removal that keeps changed rows (the default) keeps them.
      it.fails("KNOWN GAP: a sample payment the update only worked a new column out for reads as unchanged", async () => {
        const plan = ok(await staff.post<{ changed: { ref: string; label: string | null; columns: string[] }[] }>("/api/v1/apps/clients/sample-data/remove-plan"));
        expect(plan.changed.filter((c) => c.ref === "payments")).toEqual(changedBefore.filter((c) => c.ref === "payments"));
      }, 60_000);

      it("removes the sample afterwards, keeping every row the studio and its clients made", async () => {
        const removed = ok(await staff.post<{ removed: number; kept: number; byTable: Record<string, number> }>("/api/v1/apps/clients/sample-data/remove", { keepChanged: true }));
        console.info(`[sample removed, ${engine}] ${JSON.stringify(removed)}`);
        expect(removed.removed).toBeGreaterThan(0);
        const left = await all();
        const numbers = left["invoices"]!.map((i) => String(i["number"]));
        // The paid-into and the voided invoices are the studio's now, and its own invoice stays.
        expect(numbers).toEqual(expect.arrayContaining(["INV-S2039", "INV-S2040", made.invoiceNumber]));
        expect(left["payments"]!.map((p) => String(p["number"]))).toContain(made.receipt);
        expect(left["proposals"]!.map((p) => String(p["number"]))).toContain("QUO-S1142");
        expect(left["proposals"]!.map((p) => p.id)).toContain(made.proposal);
        expect(left["clients"]!.map((c) => c.id)).toContain(made.client);
        expect(left["deliverable_notes"]!.map((n) => n.id)).toContain(made.note);
        expect(left["enquiries"]!.map((e) => e["email"])).toContain("rosa.update@ventoandsons.example");
        expect((await sample()).loaded).toBe(false);
        // Every row that was not the sample's — the studio's and its clients' own — is still there.
        const ledger = before[`${prefix}sample_data`]!.rows.map((row) => ({ table: unquote(row["table_ref"]), pk: JSON.parse(unquote(row["pk"])) as Record<string, unknown> }));
        const after = await raw();
        let own = 0;
        for (const [ref, name] of Object.entries(real)) {
          const was = before[name];
          if (was === undefined) continue;
          const keyOf = (row: Record<string, string | null>) => was.key.map((k) => unquote(row[k])).join("|");
          const sampled = new Set(ledger.filter((l) => l.table === ref).map((l) => was.key.map((k) => String(l.pk[k])).join("|")));
          const still = new Set(after[name]!.rows.map(keyOf));
          for (const row of was.rows.filter((r) => !sampled.has(keyOf(r)))) {
            own += 1;
            expect([name, keyOf(row), still.has(keyOf(row))]).toEqual([name, keyOf(row), true]);
          }
        }
        expect(own).toBeGreaterThan(10);
      }, 180_000);

      it(`never writes the ${TO} sample twice: added again after the removal, it is refused whole or lands without a copy`, async () => {
        /*
         * The removal kept the studio's sample clients (their invoices were
         * paid into or voided), the proposal Cleo accepted, and the terms
         * version its sent proposals print, with the clauses that version's
         * lock ties to it. The add takes kept rows back as they are and writes
         * nothing under that lock. The accepted proposal is the studio's own
         * now, so the sample writes its own beside it, and its number
         * (QUO-S1142) clashes: Adminium refuses the add whole, in ONE
         * transaction, and nothing is written. Either way no row is ever there
         * twice, and no kept clause is rewritten.
         */
        const clausesBefore = (await all())["terms_clauses"]!;
        const counts = async () => Object.fromEntries(Object.entries(await raw()).map(([name, t]) => [name, t.rows.length]));
        const was = await counts();
        const job = ok(await staff.post<{ jobId: string }>("/api/v1/apps/clients/sample-data")).jobId;
        const done = await until(
          async () => {
            const view = ok(await staff.get<{ data: { status: string; lastError: string | null } }>(`/api/v1/jobs/${job}`)).data;
            return ["succeeded", "failed", "cancelled"].includes(view.status) ? view : undefined;
          },
          "the add to finish",
          120_000,
        );
        console.info(`[sample again, ${engine}] ${done.status}: ${String(done.lastError)}`);
        if (done.status === "failed") {
          // Only a clash with a row the studio made its own; never the in-force terms version's lock (0.3.6 refused so).
          expect(done.lastError).toMatch(/clashes with a record already there/);
          const now = await counts();
          expect(Object.fromEntries(Object.entries(now).filter(([name]) => name !== `${prefix}sample_data`))).toEqual(Object.fromEntries(Object.entries(was).filter(([name]) => name !== `${prefix}sample_data`)));
          expect((await sample()).loaded).toBe(false);
        } else {
          expect(done.status).toBe("succeeded");
        }
        const left = await all();
        const twice = (ref: string, key: (r: Row) => unknown) => {
          const seen = left[ref]!.map((r) => String(key(r)));
          return seen.filter((value, i) => seen.indexOf(value) !== i);
        };
        expect(twice("clients", (r) => r["email"])).toEqual([]);
        expect(twice("invoices", (r) => r["number"])).toEqual([]);
        expect(twice("proposals", (r) => r["number"])).toEqual([]);
        expect(twice("payments", (r) => r["number"])).toEqual([]);
        expect(twice("people", (r) => r["name"])).toEqual([]);
        expect(twice("terms_versions", (r) => r["version"])).toEqual([]);
        expect(twice("terms_clauses", (r) => `${String(r["version_id"])}|${String(r["position"])}`)).toEqual([]);
        // The clauses the removal kept are all still there, as they were.
        const byId = (list: Row[]) => [...list].sort((a, b) => String(a.id).localeCompare(String(b.id)));
        expect(clausesBefore.length).toBeGreaterThan(0);
        expect(byId(left["terms_clauses"]!.filter((r) => clausesBefore.some((b) => b.id === r.id)))).toEqual(byId(clausesBefore));
      }, 180_000);
    });
  });
});
