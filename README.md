# Client Portal

A studio's desk and a portal for its clients, installed by
[Adminium](https://adminium.dev) onto your own database. The studio writes a
proposal; the client reads it, accepts it and signs it; a project starts; the
client reviews the work and approves it; the invoices go out, the reminders
wait for a nod, and the client sees their statement and receipts. Every row
lives in your database, and every figure on every screen is one Adminium
stored.

The app is built on the **Invoices & Receipts** add-on. Its proposals and
invoices are the add-on's quote and invoice shapes, and the proposals,
invoices, receipts and statements a client prints are the add-on's own
documents. So the app **requires** that add-on: installing the app installs
(or connects) it first, and it cannot be removed while the app is installed.

The sample studio is **Outline**, a fictional two-person brand-design studio,
so the proposals, projects and invoices read like a quarter already in motion
rather than lorem ipsum.

**Live demo → [adminium.dev/demo/client-portal](https://adminium.dev/demo/client-portal)**

## What it needs

- **Adminium 0.3.99 or later.** Update Adminium first, then the app: 0.2.11
  changes no table (see "Updating to 0.2.11" below), nor do 0.2.10 and 0.2.9, and 0.2.8
  updates an install of 0.2.0 or later in place. It moves the invoices onto
  the add-on's invoice shape's second version, which takes payments online:
  the payments gain the columns an online payment fills, and every row
  already there keeps every value. From 0.2.7 a studio may install the app
  once per database: each install's screens open at their own address and
  say which install they are on every call, so a second database's desk
  reads and writes its own studio. It also adds the studio's legal texts,
  looks and consumer parts (below): new settings columns, a client's
  "private person" mark, a proposal's early-start request and a
  `withdrawals` table; nothing already there changes, and the clients'
  pages look as they did until the studio picks a look.
- **Invoices & Receipts 1.0.13 or later**, which installs with the app.
- A database on **SQLite, Postgres or MySQL**. The app creates its own tables
  there, under names Adminium gives them.
- **Email delivery** and **file storage** set up in Adminium. The app sends its
  emails through the first and keeps deliverables and handover files in the
  second.

## Updating to 0.2.11

0.2.11 needs **Adminium 0.3.99 or later**, as 0.2.10 did. It updates an
install on 0.2.10 in place, changes no table and keeps every row.

- Licensed under MIT from this version (earlier versions stay AGPL-3.0);
  built on Adminium's MIT packages 0.4.4.

## Updating to 0.2.10

0.2.10 needs **Adminium 0.3.99 or later** (0.2.9 needed 0.3.93): update
Adminium first, then the app; an older Adminium refuses the update and names
what it cannot read. It updates an install on 0.2.9 in place. It changes no
table and keeps every row, and every word reads as it did until somebody
changes it.

- **Change the app's words on your server.** Every word the desk and the
  clients' pages show can be changed in Studio › Translations, for this
  install or for every install, and the change stays across updates.
- **Your server's languages.** A language your server adds is offered on the
  desk and on the clients' pages. Its words read English until somebody writes
  them.
- **The sentence a client ticks to sign stays as shipped.** "I agree to the
  scope, the amounts and the studio's terms" cannot be changed in the eight
  languages the app ships, so what a client reads is what their signature
  stands for.
- **The legal lines in a new language.** The accept-and-sign button, the
  request to start early and the "Cancel a contract" buttons keep the law's
  wording in the eight languages; in a language your server adds they read the
  words written there for them, else English.
- **Counted words in French and Czech** follow each language's own plural
  forms. Every number reads as it did before.
- **E-mails stay in the eight languages.** On a page in a language your server
  added, Email Templates and the chase ladder open in English.

## Updating to 0.2.9

0.2.9 needs **Adminium 0.3.93**: update Adminium first, then the app; an older
Adminium refuses the update and names what it cannot read. It changes no table
and keeps every row.

- **Any licence for a skin.** A skin that uses only the published skin contract
  may be under any licence (an additional permission under AGPL section 7). The
  built-in looks' token sheet is MIT.
- **The settings say who chose the skin package.** When a skin package is worn,
  or the server's admin chose it, Settings says so over the look, and names the
  package by its key when it has no name.
- **Skin contract 1.2.** The contract minor adds the accent's tint per theme and
  pins the contract button's corner (14px), and lists the built-in looks (the
  studio's own, Editorial and Atelier), so a skin package can name them. A skin
  written for 1.1 fits as it is.
- **A built-in look named by the server.** When the served configuration names
  one of the built-in looks, the clients' pages wear it for that load.

## What it does

- **Two sides, two bundles.** The studio's **desk** and the **clients' side**
  are built separately, and the clients' bundle, which anyone on the internet
  can load, carries no desk screen at all. A test builds both and checks.
  The desk opens on its own address by default; an operator can move it inside
  Adminium's dashboard instead, where its own sidebar and header give way to
  the dashboard's.

- **The studio's desk.**
  - **Home**: the day in one sentence, what is owed, what is late and the
    work running, the open balances by how late they are, what happened
    lately, what is waiting on a client, and what falls due this week.
  - **Schedule** and **Capacity**: the month's calls, press checks and days
    away (and a holiday calendar's days, when the Holiday calendars add-on is
    attached), and "Can we take this?": the open days in the weeks ahead
    against the work running and the proposals out, and when an enquiry of
    each size could start.
  - **Enquiries**: the inbox of people who asked about work. Start a
    proposal, send a reply drafted from the enquiry, park it for a month, or
    say a polite no. "Log a call" adds one by hand.
  - **Proposals** and the **Composer**: a proposal or an invoice written in
    one place, with its scope, its lines and a rail showing the figures while
    you type.
  - **Scoping worksheet**: a stage priced from the rate card, with a reserve
    drawn from how far past stages ran over. Nothing is kept until it becomes
    a proposal draft, and every amount on that draft is Adminium's.
  - **Projects**: a board of running, paused and finished work. Each project
    has its milestones, its deliverables and the client's brief. The
    **deliverable review** shows the file with pins dropped on it, versions
    one at a time or two side by side, and the notes both sides wrote. The
    **handover** is one share link for a finished project, with every file
    (downloadable as one zip), the fonts licensed in the client's name, and
    notes for the next print run.
  - **Clients**: every client as a card, and each client's record: what is
    open and overdue, what they have paid, how fast they pay, private notes,
    every document, and their side of the portal to preview read-only.
  - **Invoices**: six filters (All, Open, Overdue, Draft, Paid, Void). Record
    a payment, including a part payment. A studio manager may void an unpaid
    invoice or a recorded payment. Once the studio takes payments online
    (below), "Copy pay link" sits beside "Record payment", a payment a client
    made online says so ("Online · Stripe"), and a studio manager may refund
    it.
  - **Chasing**, with held reminders. Every sent invoice gets three
    reminders, each due on its day of the invoice's ladder, and **none goes
    out until someone approves it**. Each one can be edited while it waits,
    sent early or skipped. A later reminder replaces an earlier one still
    waiting, and paying or voiding the invoice drops them. Sending the third
    pauses the project, as the terms the client agreed to say.
  - **Money**: six months invoiced and collected, what is still owed by how
    late it is, what is out for signature, and what it costs to open the door
    each month (a studio manager keeps those running costs).
  - **Expenses** and **Suppliers**: purchases at cost with their receipts,
    passed on to the client's draft invoice at cost and never twice, and the
    address book of the people the studio buys from.
  - **Time**: hours logged by hand or by a running clock that Adminium keeps,
    so it survives a reload and shows on another computer. Adminium works out
    the hours when it stops. Time moves onto the client's draft invoice at the
    day rate.
  - **Archive**: finished projects by year, each worth what its sent
    invoices came to.
  - **Printed copy**: an invoice, proposal, receipt or statement as the
    client receives it, drawn by the add-on, on Letter or A4.
  - **Terms & signature**: accepted is not the same as signed. Who agreed,
    when, against which terms version, and the fingerprint Adminium stored.
    Terms are versioned, and a version is locked once a proposal naming it is
    sent.
  - **Settings** (studio manager only): the studio, the people clients deal
    with, the email sign-off, which notices the studio gets, the add-on's own
    invoice settings, and the rate card.
  - **Every email we send**: each email a client or the studio receives, as
    it will look, in each language, and a test that only ever goes to the
    studio's own address.

- **The clients' side.**
  - **Sign in by an emailed link or code.** The client types the address the
    studio writes to, and the page gives the same answer whatever they typed,
    so it never tells anyone whether an address belongs to a client. The
    email carries a link and a six-digit code for opening it on another
    device. The link only signs someone in when they press Continue, so a
    mail scanner that follows it spends nothing.
  - **Their proposals**: accept and sign by typing their name against the
    terms version the proposal names, decline with a note, or ask for a new
    price on one that is out of date.
  - **Their projects and the review**: milestones, and the work shared with
    them. They can open a file, write back, approve it, or ask for changes.
  - **Their invoices**: the lines, the payments so far, the balance, how to
    pay, and "I've sent a payment" to tell the studio. Once the studio takes
    payments online, "Pay now" too.
  - **Statement & receipts**: everything invoiced and paid over a period,
    with a receipt for each payment.
  - **The brief**: the studio's questions, answered on the client's own
    time, saved as they type.
  - **A shared handover link**: one finished project's files, fonts and notes
    on one page, with no sign-in and nothing else of the client's, until the
    studio stops the link or it runs out.
  - **An enquiry form** at `/enquire`, for the studio's own website to link
    to. It needs no sign-in: the browser does a human check on its own, each
    address and each hour have a limit, and nothing comes back but when it
    arrived. The studio gets an email about each one.

  Everything a client reads is their own. Another client's document answers
  exactly like one that does not exist.

- **Every figure is Adminium's.** Line amounts, totals, tax, paid, balance,
  document numbers, states, who signed and when, and the fingerprint of what
  they agreed to are all worked out and stored by Adminium. After a write the
  screen reads the document back rather than trusting its own arithmetic. The
  composer's rail does show figures while you type, worked out the same way
  (exact fractions, rounded once), but it never sends them.

- **A write that stops half-way can be finished.** Starting a project writes
  the project, its milestones, the first stage's invoice and its line. If
  that fails part-way, "Finish it" runs the rest, and a retry never writes a
  row twice: every row carries its step's own key.

- **Two roles.** *Studio* runs the desk. *Studio manager* can also change
  the set-up, void, discard a draft and reopen a finished project. The desk
  hides a button by role, but it is Adminium's grant that refuses the write.

- **The studio's legal texts.** The legal notice and the privacy notice are
  written in Adminium's Studio › Legal texts, as numbered versions, and
  shown on the clients' pages at `legal/<page>`, linked from a legal band
  under the footer on every clients' page (and from the enquiry form's
  privacy line). The studio's terms stay its own locked versions of
  clauses, each proposal naming the one it was accepted on.

- **Selling to consumers, behind one switch.** "Sells to consumers in the
  EU" (Settings, off by default: a studio's clients are businesses). While
  it is on, the accept step asks whether the work may start inside the
  client's 14 days to withdraw and keeps the answer; the client gets a
  confirmation e-mail with the accepted terms version's clauses, the
  withdrawal information and the model form; the pages show the withdrawal
  information and "Cancel a contract", whose declarations the desk checks
  under Cancellations. Whoever the client is, "Accept and sign" is the
  Adminium kit's locked contract button ("Angebot zahlungspflichtig
  annehmen und unterschreiben"). A client may be marked a private person,
  and the desk warns before a proposal goes to one while the switch is off.

- **Looks and skins.** On the desk's Settings a manager picks a look for
  the clients' pages (the studio's own, Editorial or Atelier), an accent
  per theme (held to AA, the card shows the colour drawn) and the line
  under the studio's name, and opens a Preview with the values unsaved.
  A studio may also wear a skin package of its own, written for the
  clients' skin contract (`public/skin-contract.json`): it draws the
  header, an announcement and the footer; every screen's main, the
  contract button and the legal band stay the page's.

- **Twenty-one emails, all in the outbox.** The `messages` table is the outbox,
  so every email can be seen, approved, edited, sent early or skipped. The
  notices to the studio each have their own switch in Settings. Every one is
  service mail: each email to a client is about their own proposal, work or
  invoice, so Adminium's do-not-email list never stops it, and the studio
  sends no newsletter.

- **Paying online, when the studio wants it.** The invoices can be paid
  online through Adminium's own payments: the studio connects Stripe or
  PayPal in Adminium (Studio → Payments) and switches this app on there
  (Apps). The app arrives switched off, and until it is on, every screen and
  email reads exactly as before.
  - **On the client's invoice**, "Pay now" sits above How to pay and "I've
    sent a payment", which stays for bank transfers. It opens Adminium's pay
    page in a tab of its own (the portal keeps the client signed in), for
    what the invoice still owes; back on the portal, the invoice is read
    again and shows paid, "Paid online · receipt emailed", or says how the
    payment stands: the bank still confirming it (some ways take days; the
    invoice then offers no way to pay, also when opened again, until the
    bank has answered), didn't finish, or the time on the pay page ran out
    (nothing was taken, and every way to pay is back). The client types no
    card details anywhere in the app. A payment made online clears "I've
    sent a payment", as one the studio records does.
  - **In the emails**, the invoice and its three reminders carry "Pay
    {amount} online" while the invoice can be paid online, and read as
    before when it cannot. The receipt is the app's own email, so a client
    never gets two. The printed invoice carries the pay link and its code to
    scan, drawn by the add-on, while something is owed.
  - **On the desk**, "Copy pay link" copies the link a client already holds
    while it works (copying never retires it), else makes one, and says until
    when it works. A payment made online is never voided: a studio manager
    refunds it, in Adminium's own two steps, and the balance opens again by
    what was refunded. Installing or updating the app lists the studio
    manager's refund right on Adminium's check, ticked, to untick.
  - **Rehearsing**: while someone who manages payments rehearses in
    Adminium, a sample invoice can be paid in test mode, under a band only
    they see.

- **Clients, as Adminium knows them.** The clients are the studio's people:
  the contact's address, name and language, and the copies of them on an
  enquiry, a signed proposal, work approved on the clients' side and a note
  written there. Finding, exporting or erasing a person by their address
  reaches all of it. The proposals a client signed and the terms they were
  sent under are a contract the law makes the studio keep, and the invoices,
  their lines and the payments are kept for tax: an erasure leaves those as
  they are and says so. (The app's `people` table is the studio's own team,
  not its clients.)

- **Live.** A change made on another computer, or by a client on the portal,
  reaches the desk as it happens.

- **An Overview page of widgets** inside Adminium's dashboard: 23 cards drawn
  by Adminium's own widgets from the app's tables, showing the money and the
  work, how old the money owed is, what needs someone's attention, six months
  invoiced and collected, and this week's milestones. Every card that leads somewhere
  opens its list already filtered to exactly what the card counts. Beside it
  are record pages for clients, enquiries, proposals, projects,
  deliverables, invoices, payments, emails, time, expenses, suppliers, studio
  dates, running costs and the studio's set-up.

- **Sample data, at 28 July.** Outline's six clients and about six months of
  history, added from Adminium (at install, or later from the app's page) and
  removed again. Removing it keeps any sample row your own records depend on.
  Dates are relative to the day the sample is added, so its history keeps its
  shape. The figures are written for, and tested at, Tuesday 28 July 2026,
  which is the demo's day. Sample numbers carry an `S` (`INV-S2039`), so a
  real studio's first invoice is never one of them.

- **Eight languages, including one right-to-left.** English, German, French,
  Czech, Danish, Simplified and Traditional Chinese, and Egyptian Arabic,
  covering the screens, the emails, the dashboard pages' labels and the
  sample itself. Plurals go through `Intl.PluralRules` in each locale's own
  CLDR order.

- **RTL by construction.** Every positional rule is a CSS logical property,
  so in Arabic the layout mirrors while the digits inside a money cell stay
  left-to-right.

- **Light and dark themes**, following the OS at first, with a switch on
  both sides. Inside the dashboard, the dashboard's theme and language win.

- **Self-hosted fonts.** Manrope and JetBrains Mono ship as woff2 in
  `public/fonts/`.

## Installing it

Install Client Portal from Adminium's app catalog and pick the database it
should use. Adminium installs Invoices & Receipts first if it is not there
yet, then creates the app's tables, the Overview and record pages, the two
roles, the clients' browser key and the emails. Tick sample data at the
install step to start with Outline's studio, or add it later.

Once installed, the desk is served at `/apps/clients/staff/` and the clients'
side at `/apps/clients/customer/`. A studio can also give the clients' side a
domain of its own.

**Coming from 0.1.x?** 0.2.0 is a different app on new tables, and it cannot
update a 0.1.x install in place. Uninstall 0.1.x first (its tables stay
unless you choose to drop them), then install 0.2.0. Nothing is carried over
from the old tables.

## This app's words

Every word the app shows is in `translations/`, the folder Adminium reads from
0.3.99 (format `adminium-translations/1`), in eight languages: English (US),
German, French, Danish, Czech, Arabic (Egypt) and Chinese (Simplified and
Traditional). On a server, the people who run it can change any of these
words, add a language of their own, and switch one off; the app reads what
they wrote over its own words, offers the server's languages on the desk and
on the clients' pages, and shows English for a word nobody wrote in a
language. Adminium is updated first: an older one never names a change, and
the app's own words stand.

- **The parts.** `translations/customer/<tag>.json` holds the clients' pages'
  and the enquiry form's words (`client.*`, `enquire.*`), `shared/` the
  chrome both sides draw (`nav.*`, `frame.*`, `portal.*`, `status.*` …),
  `staff/` the desk's, and `manifest/` the dashboard's labels for this app,
  keyed by their English. A key is in one part only. The clients' build
  carries `customer` and `shared` and nothing of `staff`, and a test of the
  built bundles holds it to that.
- **Changing a word.** Edit it in every language's file and run `npm test`.
  The build writes `manifest.json`'s labels from `translations/manifest`
  (`npm run manifest`), and a test fails when the two differ.
- **A new key.** Add it to every language's file of the part whose prefix it
  takes, then run `npm run words -- --check`, which says whether the folder
  is in order (`npm run words` writes it back).
- **Plurals.** A word that counts is written `{count} invoice|{count} invoices`:
  one form for each of the language's plural categories as `Intl` names them,
  in the order zero, one, two, few, many, other. English, German and Danish
  take two forms, French three, Czech four, Arabic six and Chinese one.
- **Locked words.** The sentence a client ticks to accept and sign a proposal
  (`client.proposal.agree`, `client.proposal.agreeNoTerms`) is listed in
  `locked` in `translations/index.json`: the signature and the fingerprint of
  what was signed are kept with that tick, so no server may change it in the
  eight languages the app ships.
- **The legal words.** The accept-and-sign button, the early-start request and
  the "Cancel a contract" buttons are the legal kit's, locked in its eight
  languages. In a language the server added they read the words written there
  for the kit, else the English. The statutory withdrawal information and the
  model form (`src/legal/texts.ts`) are the law's wording and stay in the
  app's eight languages, English elsewhere.
- **The e-mails' words** stay in `src/manifest/email-words.ts`, written into
  `manifest.json` with the e-mail templates, and the demo card's in
  `src/demo/strings.ts`.
- **Invoices & Receipts' shapes** (`src/manifest/vendored/invoices-shapes.json`)
  are the add-on's file, copied as it is: their labels are the add-on's.
- **Checking it.** `adminium words check .` reads the folder as a server does;
  `src/i18n/translations-folder.test.ts` runs a copy of the server's reader
  over it.

The scripts in `scripts/words/` are generic: `config.mjs` says where this
app's words were kept before the folder and which part each old area went to.

## The demo

The [website demo](https://adminium.dev/demo/client-portal) runs with no
server, and plays the pay step without one: "Pay now" on a client's invoice
records what is owed as a payment made online, and nothing leaves the page,
no money included. It loads the app's real sample in memory at 10:00 on Tuesday 28 July
2026, and a stand-in plays Adminium's part: the same rules for every write,
the same outbox, the same fingerprints. The demo's card offers:

| Control | What it does |
| --- | --- |
| **Studio / Client** | Switches between the desk and the client's side. The loop closes across it. |
| **Screens** | Jumps to any screen of the side on show. Some carry shortcuts: *The client accepts and signs*, *Part payment*, *Let the link expire* … |
| **Clock** | Moves the day on a week at a time, then puts it back with the sample as it was. |
| **Language** | Eight locales, including Arabic, which flips the layout to RTL. |
| **Theme** | Light or dark. |

The demo's printed copies are the ones the add-on drew at build time, and
nothing it "sends" reaches anyone.

## Local development

```bash
npm install
npm run dev
```

With no Adminium settings, `npm run dev` runs the demo at the URL Vite
prints (default http://localhost:5173). The address can open one screen
directly: `?persona=client&view=home&theme=dark&lang=ar-EG`.

`npm run dev:hosted` serves the desk with hot reload against a local
Adminium, proxying `/api` to `ADMINIUM_DEV_API` (default
`http://127.0.0.1:4600`). Sign in once on Adminium's own address; the
session cookie then works for the dev server too.

| Script | What it does |
| --- | --- |
| `npm run dev` | The demo, with hot reload. |
| `npm run dev:hosted` | The desk against a local Adminium, with hot reload. |
| `npm run build` | Type-check, then build the demo at base `/`. |
| `npm run build:demo` | Type-check, then build the website demo at `/demo/client-portal/app/`, with the card's `demo.json`. |
| `npm run build:surface` | Build both sides as Adminium serves them, into `dist-surface/clients/staff` and `dist-surface/clients/customer` (also `build:surface:staff` and `build:surface:customer`). |
| `npm run preview` | Preview a build locally. |
| `npm test` | The whole suite (Vitest). |
| `npm run manifest` | Rewrite `manifest.json` from `src/manifest/` and `translations/manifest` (`build` and `build:surface` run it first). |
| `npm run words` | Write `translations/` back in order; `-- --check` writes nothing and says whether a file would change. |
| `npm run sample` | Rewrite the part of `src/data/sampleRows.ts` that comes from the manifest (each column's default and the rules rows are settled by). |
| `npm run row-types` | Rewrite `src/data/types.ts` from the manifest. |
| `npm run lexicon` / `lexicon:check` | Copy, or check, the release word list the manifest's words are held to (from the add-ons checkout). |

`manifest.json`, `src/data/types.ts` and the manifest-derived part of
`src/data/sampleRows.ts` are written from source, and tests fail when the
checked-in copies drift from it.

### The three-engine contract

`src/contract/contract.test.ts` installs this repo's own manifest and sample
on a **built** Adminium with the Invoices & Receipts add-on, then walks
through the whole contract: install, the sample at 28 July, every invoice's
totals, two payments racing for the same balance, a void and its reminders,
a client signing in by link and accepting a proposal, and the sample
removed. The demo plays the same scenario and is held to the same figures,
so the demo cannot drift from what Adminium does.

It needs two checkouts and skips (saying why) without them:

| Variable | What it points at |
| --- | --- |
| `ADMINIUM_REPO` | An Adminium checkout with its server, dashboard and e2e script built (`pnpm turbo run build --filter="@adminium/e2e..."`). |
| `ADD_ONS_REPO` | An add-ons checkout with Invoices & Receipts built. Defaults to `../add-ons`. |
| `TEST_POSTGRES_URL` | Adds the Postgres run. SQLite always runs. |
| `TEST_MYSQL_URL` | Adds the MySQL run. |

```bash
ADMINIUM_REPO=../adminium ADD_ONS_REPO=../add-ons \
TEST_POSTGRES_URL=postgres://postgres:postgres@127.0.0.1:5432/postgres \
TEST_MYSQL_URL=mysql://root@127.0.0.1:3306 \
npx vitest run src/contract
```

Two more prove an update in place on the same three engines: the released
0.2.0 (`src/contract/update.test.ts`) and the released 0.2.7
(`src/contract/update-latest.test.ts`), each the published file, refused
unless it matches `RELEASES.json`, installed on the Adminium it was released
for, that Adminium upgraded in place to `ADMINIUM_REPO`, and the app updated
to this build with every row kept byte for byte (the payments gain the
columns an online payment fills; the payments already there keep all they
paid, and paying online arrives switched off).

| Variable | What it points at |
| --- | --- |
| `CONTRACT_FROM_TARBALL`, `CONTRACT_FROM_ADMINIUM` | `clients-0.2.0.tgz` from `downloads.adminium.dev/apps/clients/`, and an Adminium `v0.3.3` checkout, built. |
| `CONTRACT_LATEST_TARBALL`, `CONTRACT_LATEST_ADMINIUM` | `clients-0.2.7.tgz`, and an Adminium `v0.3.49` checkout, built. |

`ADMINIUM_REQUIRE_CONTRACT=1` turns a skip into a failure. CI's `contract`
workflow sets it and runs all three engines, alongside the drift checks for
the copies this repo keeps of other repos' files (the add-on's shapes, the
manifest validator, the word list and the demo's printed copies) and both
surface builds plus the demo. The `ci` workflow builds and runs the suite.

## Project structure

```
src/
  app/         App shell, the route table for both sides, deep links
  screens/     the desk's screens (one file per view) and client/ (the clients' side)
  sheets/      the desk's dialogs: record a payment, start a project, send …
  state/       the desk and portal stores; actions.ts (the desk's writes),
               clientActions.ts (the client's)
  data/        ports.ts (the doors every read and write goes through), sink.ts
               (where the desk's writes go), the Adminium and public-API sources,
               row types written from the manifest, the sample resolver
  manifest/    the typed modules manifest.json is written from
  demo/        the demo's stand-in world, rules, outbox and printed copies
  i18n/        8-locale runtime: the folder's words, the server's edits
  components/  the two frames, sheets, toasts, shared pieces
  lib/         the studio's clock, money and dates for display
  styles/      tokens and one stylesheet per area
  contract/    the three-engine contract and its harness
  testing/     shared test helpers and the vendored manifest validator
translations/  every word the app shows, by part and language
seeds/         clients.sample.json, the sample Adminium adds
scripts/       manifest, sample and row-type writers, sync checks, release
public/fonts/  self-hosted Manrope + JetBrains Mono (woff2)
```

## License

[MIT](LICENSE) © 2026 Client Portal. An example app for Adminium.

## Building on this app with a coding agent

The Adminium skills teach Claude Code, Codex and other agents to build and change an app:
`npx skills add Adminiumjs/skills` — https://github.com/Adminiumjs/skills
