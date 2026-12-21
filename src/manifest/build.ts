/**
 * `manifest.json`, assembled from the modules beside this file.
 *
 * The manifest is what Adminium installs: the tables and their rules, the
 * pages, the roles, the clients' doors, the emails, and the add-on the app is
 * built on. It is written from typed modules rather than by hand because it is
 * long and mostly the same eight languages over and over; the modules say
 * each thing once. The file itself is still the product's input, checked in,
 * and `manifest-drift.test.ts` fails when it and the modules disagree
 * (`npm run manifest` re-writes it).
 */
import { ADD_ONS } from "./add-ons.ts";
import { DOCUMENTS } from "./documents.ts";
import { emailTemplates } from "./emails.ts";
import { untranslated } from "./labels.ts";
import { KINDS, OUTBOX } from "./outbox.ts";
import { NAV_GROUPS, pages } from "./pages.ts";
import { PEOPLE } from "./people-word.ts";
import { PUBLIC_ACCESS, PUBLIC_KEYS } from "./public.ts";
import { ROLES } from "./roles.ts";
import { TABLES } from "./tables.ts";

/**
 * This release. The version moved 0.1.3 → 0.2.0 once (its tables were new);
 * 0.2.1 adds the back office to 0.2.0's tables and updates an install of it in
 * place (`updatesFrom` below; proved by `contract/update.test.ts`). 0.2.2
 * changes no table: it asks for Adminium 0.3.7 (`MIN_ADMINIUM`). 0.2.3
 * changes no table either: approved work may go back to review, and it asks
 * for Adminium 0.3.9. 0.2.4 changes no table: a client's invoice stays on
 * screen once they say they paid, and it asks for Adminium 0.3.11. 0.2.5
 * keeps a version's file and a handover file with their row (`column.file`),
 * so a client opens them again, and it asks for Adminium 0.3.28. 0.2.6
 * changes no table: it tells Adminium who the clients are and where they are
 * copied, that every email is service mail, and which tables the law keeps.
 * 0.2.7 changes no table: a studio may install the app once per database.
 * 0.2.8 moves the invoices onto the invoice shape's second version: the
 * payments gain the columns an online payment fills (the rows already there
 * keep every value), and a client may pay an invoice online once the studio's
 * Adminium takes payments. It asks for Adminium 0.3.91 and Invoices &
 * Receipts 1.0.13. 0.2.10 changes no table: its words can be changed on the
 * server, and its screens offer the server's languages; it asks for Adminium
 * 0.3.99. 0.2.11 changes no table: it is the first version licensed under MIT,
 * built on Adminium's MIT packages 0.4.4; it asks for Adminium 0.3.99.
 */
export const VERSION = "0.2.11";

/**
 * The Adminium release that first reads everything below: formulas, numbers
 * without gaps, states, sign-in links, held emails, and apps built on an
 * add-on's shape. Written from the version actually released, never guessed.
 * 0.3.7 is the first that adds the sample again after a removal kept terms a
 * sent proposal uses: it keeps their clauses, and writes none under them.
 * 0.3.9 is the first that lets a reply to an enquiry carry its own words, and
 * that offers a client only the door their "I've sent a payment" may use.
 * 0.3.11 is the first that takes that payment from a client added after the
 * install (one with no tax rate of their own) instead of refusing it.
 * 0.3.28 is the first that keeps a column's uploaded file with its row
 * (`rules.file`): one uploaded for a plain column is never attached, and
 * 0.3.30 serves a client only a file attached to the row they read.
 * 0.3.38 is the first that reads who the clients are and where they are
 * copied (`people`), each email's class, and the tables the law keeps.
 * 0.3.49 is the first that installs an app once per database and reads which
 * install a call is from (`frontends[].instances`).
 * 0.3.60 is the first that lets an app's invoices be paid online
 * (`payments.payables`, arriving switched off), gives an app's role the
 * refund of its own payments (`payments:@:refund`), and answers a client's
 * page whether it may pay online now, and where.
 * 0.3.61 is the first that tells a client's page how an invoice's payment
 * stands (the bank confirming it, didn't finish, the time on the pay page ran
 * out), and keeps the clients' access through an update.
 * 0.3.91 is the first that gives the clients' side a look of the studio's
 * own: the skin a frontend names, its slots and hosts (0.3.82), the legal
 * texts an install keeps and a contract placed under them (0.3.86, 0.3.89),
 * and the customer side's gate and its served surface (0.3.91).
 * 0.3.93 is the first whose skin kit (1.2) reads the clients' skin contract
 * 1.2: the contract button's own corner and a tint share per theme.
 * 0.3.99 is the first that serves the words people changed in Adminium for
 * this app, read by its screens over its own (the config's
 * `translations: { v, base }` and `_words/<part>/<tag>.json`), offers the
 * server's own languages on both sides (the config's `languages`), and serves
 * the legal kit's words written there in a language the kit does not ship
 * (`_words/legal`, read through the kit's resolver, first in the 0.3.99
 * kit).
 */
export const MIN_ADMINIUM = "0.3.99";

/**
 * The skin contract the clients' side speaks (`public/skin-contract.json`,
 * served beside its `index.html`): a studio's own skin package written for it
 * draws the announcement, the header and the footer (tier B).
 */
export const SKIN_CONTRACT = "1.2";

/**
 * The legal texts the clients' pages show, kept by Adminium per install (0.3.86+), written in Studio › Legal texts: a
 * legal notice and a privacy notice, needed wherever the studio is. The studio's terms stay its own versioned clauses
 * (`terms_versions`, locked once sent, the version each proposal accepted on it), and the withdrawal information
 * is the law's own text for a service (`../legal/texts.ts`), shown while the studio sells to consumers in the EU
 * (`eu_on`, off until it says so). The business is the studio's own settings while the owner has named none in
 * Studio, never another install's. 0.2.7 kept no legal text, so there is nothing to import.
 */
export const LEGAL = {
  kinds: ["legal_notice", "privacy"],
  eu: { table: "settings", column: "eu_on" },
  identity: { table: "settings", name: "name", address: ["address"], email: "reply_to" },
};

const ENV = {
  VITE_ADMINIUM_API_BASE_URL: { required: false, example: "https://admin.example.com" },
  VITE_ADMINIUM_PUBLISHABLE_KEY: { required: false, example: "adm_pub_..." },
};

/** The desk's screens, as the address bar names them. */
export const STAFF_ROUTES = {
  home: "/",
  schedule: "/schedule",
  capacity: "/capacity",
  enquiries: "/enquiries",
  proposals: "/proposals",
  projects: "/projects",
  clients: "/clients",
  invoices: "/invoices",
  chasing: "/chasing",
  money: "/money",
  expenses: "/expenses",
  suppliers: "/suppliers",
  time: "/time",
  terms: "/terms",
  settings: "/settings",
  archive: "/archive",
};

/** The clients' side. A sign-in link lands on `/c` and a shared handover on `/h`; their tokens ride the fragment. */
export const CUSTOMER_ROUTES = {
  find: "/",
  link: "/c",
  home: "/home",
  proposals: "/proposals",
  projects: "/projects",
  invoices: "/invoices",
  statement: "/statement",
  brief: "/brief",
  handover: "/h",
  enquire: "/enquire",
  cancel: "/cancel",
};

/**
 * Paying an invoice online. The invoices are built on the add-on's invoice
 * shape, which already says what is owed and where a payment lands, so the
 * app says only where the pay page sends a client back (their invoices) and
 * that the receipt is the app's own email (`payment-receipt`, sent on every
 * recorded payment), so a client never gets two. Adminium installs it switched
 * off: someone who manages payments switches the app on in Payments, and until
 * then every screen and email reads as it always has.
 */
export const PAYMENTS = {
  payables: [{ table: "invoices", shape: true, returnTo: CUSTOMER_ROUTES.invoices, receipt: "app" }],
};

/** `laterPages`: also the pages declared for later — only the test that proves they install asks. */
export function buildManifest(opts: { laterPages?: boolean } = {}): Record<string, unknown> {
  return {
    kind: "app",
    manifestVersion: 1,
    key: "clients",
    name: "Client Portal",
    version: VERSION,
    publisher: { id: "adminium", name: "Adminium", url: "https://adminium.dev" },
    license: "MIT",
    description: {
      key: "mft.clients.desc",
      fallback:
        "A studio's desk and a portal for its clients: proposals they accept and sign, projects they review, invoices and receipts they see — backed by your own database.",
    },
    categories: ["operations", "crm"],
    compatibility: {
      minAdminiumVersion: MIN_ADMINIUM,
      engines: ["sqlite", "postgres", "mysql"],
      requires: ["email-delivery", "file-storage"],
      // 0.1.x kept its tables unprefixed and in another shape: it cannot be
      // updated in place (uninstall it first — its tables are kept).
      updatesFrom: ">=0.2.0",
    },
    capabilities: ["email-delivery", "file-storage", "realtime"],
    frontends: [
      { side: "staff", kind: "spa", entry: "index.html", env: ENV, placement: "external", instances: true, routes: STAFF_ROUTES },
      { side: "customer", kind: "spa", entry: "index.html", env: ENV, instances: true, routes: CUSTOMER_ROUTES, skin: { contract: SKIN_CONTRACT } },
    ],
    addOns: ADD_ONS,
    documents: DOCUMENTS,
    navGroups: NAV_GROUPS,
    requiredSchema: { prefixed: true, tables: TABLES },
    pages: pages(opts.laterPages === true),
    roles: ROLES,
    publicKeys: PUBLIC_KEYS,
    publicAccess: PUBLIC_ACCESS,
    people: PEOPLE,
    outbox: OUTBOX,
    emailTemplates: emailTemplates(KINDS),
    payments: PAYMENTS,
    legal: LEGAL,
    sampleData: { file: "seeds/clients.sample.json" },
  };
}

/** The manifest as it is written to disk: two-space JSON and a final newline. */
export function manifestText(): string {
  const text = `${JSON.stringify(buildManifest(), null, 2)}\n`;
  const missing = untranslated();
  if (missing.length > 0) {
    throw new Error(
      `these labels have no translation in translations/manifest, so the manifest would show English in seven languages:\n  ${missing.join("\n  ")}`,
    );
  }
  return text;
}
