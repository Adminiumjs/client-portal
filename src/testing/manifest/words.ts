/*
 * VENDORED VERBATIM from packages/manifest/src/words.ts.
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
 * The words of a manifest that only a newer Adminium reads.
 *
 * A manifest block or rule added after a release is refused by every older
 * server as an unknown key — a sentence that names the key and not the cure.
 * So a manifest that uses one says so in `compatibility.minAdminiumVersion`:
 * the older server then answers "needs Adminium <version>" before it parses
 * anything. This walker lists the words a document uses, each with the place
 * it is written; the validator turns the list into the floor rule, and the
 * server reads the same list to refuse a word it parses and does not run yet.
 *
 * It reads the plain document, not the typed manifest, so the schema file may
 * import it without the two files importing each other.
 */
import { LEGAL_EDIT_GRANT, LEGAL_FLOOR } from './legal.ts';
import { LEAVE_MIN, LEAVE_TEAM_MIN } from './leave-shape.ts';
import { OUTBOX_PRODUCERS_BEFORE } from './outbox.ts';
import { placeholdersIn } from './placeholders.ts';

export interface ManifestWord {
  /** The word as a refusal names it: `pages`, `requiredSchema.prefixed`, `column.addOnLink`. */
  word: ManifestWordName;
  /** Dotted path to where the document writes it. */
  path: string;
}

type Doc = Readonly<Record<string, unknown>>;

const isDoc = (value: unknown): value is Doc => typeof value === 'object' && value !== null && !Array.isArray(value);
const list = (value: unknown): readonly unknown[] => (Array.isArray(value) ? value : []);

/** The most a file column took before guests could upload into it: past this, a column needs the release that reads it. */
export const FILE_COLUMN_EARLIER_MAX_BYTES = 25 * 1024 * 1024;

/**
 * The first Adminium that reads the words of texts. The one place it is
 * written: if the release number moves, this line moves.
 */
export const SMS_WORDS_FLOOR = '0.3.76';

/**
 * The first Adminium that holds a public tick for its confirmation mail
 * (`publicAccess[].consent.confirm`). If the release number moves, this line moves.
 */
export const CONSENT_CONFIRM_FLOOR = '0.3.83';

/** The top-level blocks an add-on shares with an app since the install floor. */
export const ADD_ON_INSTALL_BLOCKS = [
  'pages',
  'roles',
  'optionLists',
  'emailTemplates',
  'outbox',
  'documents',
  'sampleData',
  'publicAccess',
  'publicKeys',
  'navGroups',
  'seeds',
  'automations',
  'addOns',
] as const;

/**
 * Every word the walker can name. The walker's own type: a word it names and
 * this list lacks does not compile. A server keeps one answer per name — it
 * runs the word, or it refuses a manifest that uses it — and its tests read
 * this list to see that none is left without one.
 */
export const INSTALL_FLOOR_WORD_NAMES = [
  ...ADD_ON_INSTALL_BLOCKS,
  'requiredSchema.prefixed',
  'addOn.settingsTable',
  'addOn.ledgers',
  'addOn.adjuster',
  'addOn.words',
  'addOn.recordTabs',
  'recordTab.presence',
  'addOn.hostApi.2',
  'addOn.lookUp',
  'ledger.decides',
  'table.indexes',
  'table.postings',
  'table.adjust',
  'states.actions',
  'states.planned',
  'column.addOnLink',
  'column.addOnLink.default',
  'column.tableRef',
  'column.announce',
  'column.plainText',
  'column.customerKey',
  'column.codeLast4',
  'code.givenByLedger',
  'addOn.framedPage',
  'lookup.held',
  'adjuster.vouchers.held',
  'rollup.capUnless',
  'rollup.latest',
  'roles.tables',
  'roles.writableFrom',
  'toolbar.links',
  'config.tabs',
  'config.bulk',
  'sampleData.addOns',
  'sampleData.people',
  'app.seeds',
  'table.occupies',
  'sequence.sample',
  'email.onlyWith',
  'email.onlyWithout',
  'outbox.pages.app',
  'outbox.relayAcceptedAt',
  'rows.pair',
  'unlockBy.self',
  'availability.words',
  'addOn.steps',
  'addOn.assistant',
  'automations.addOnStep',
  'email.showWhen',
  'placeholder.backup',
  'frontend.mobile',
  'column.staff',
  'table.belongs',
  'table.private',
  'table.access',
  'table.readLog',
  'table.fromTemplate',
  'table.expiryNotice',
  'belongs.throughPrivate',
  'belongs.identity',
  'table.leave',
  'table.leave.absenceByTeam',
  'staffAccounts',
  'personImport',
  'roles.invitedByApp',
  'roles.followsFrom',
  'roles.peopleManage',
  'roles.leaveReport',
  'changes.notLoop',
  'copy.clearsWithLink',
  'stamp.follows',
  'shape.create',
  'table.appGrants',
  'roles.rows',
  'rows.several',
  'listing.while',
  'states.handOver',
  'app.modules',
  'roles.names',
  'app.maps',
  'app.recordClasses',
  'automations.staffRecipient',
  'automations.perSpell',
  'automations.urgent',
  'automations.digest',
  'digest.reach',
  'digest.sum',
  'digest.by',
  'digest.target',
  'digest.within',
  'automations.stepName',
  'automations.many',
  'automations.replyTo',
  'automations.lead',
  'automations.leadAlone',
  'automations.listed',
  'automations.staffName',
  'automations.recordUrl',
  'automations.was',
  'automations.settingAmount',
  'automations.settingValue',
  'automations.daysAfter',
  'automations.settingElse',
  'outbox.replyTo',
  'outbox.onDelete',
  'column.mentions',
  'column.place',
  'column.area',
  'column.linkable',
  'linkable.same',
  'column.file',
  'config.board',
  'board.toolbar',
  'board.secondAmount',
  'board.daysLabel',
  'states.notPast',
  'states.moveOnCreate',
  'publicAccess.requiresWhen',
  'frontend.records',
  'nav.offRail',
  'navLinks',
  'outbox.staffName',
  'card.module',
  'card.columnLabels',
  'link.staffPath',
  'column.changes',
  'rows.notBy',
  'rows.via',
  'rows.notThrough',
  'states.carries',
  'table.removal',
  'column.history',
  // Checked against another column: a number or a time of day against another, an end at most so many days after a start; a moment not before now.
  'bounds.other',
  'bounds.now',
  // A stamp no writer and no file may give a value of its own.
  'stamp.strict',
  // A column a stamp fills and `requiredWhen` asks for: a brought line must carry it.
  'requiredWhen.stamp',
  // Marketing or service: each outbox kind's class, and a rule's e-mail to the record's own address.
  'outbox.classes',
  'automations.emailClass',
  // The tables that hold an app's people, and where else a person is copied.
  'people',
  // A table whose rows the law keeps.
  'table.keep',
  // A consent tick a stranger gives on a public entry, with the sentence shown and its version.
  'publicAccess.consent',
  // More rules than a manifest could ship before (twenty-four).
  'automations.more',
  // An add-on's forms: the tables that hold its forms, answers, invitations and files.
  'addOn.forms',
  // A table an app opens to forms, through an entry under the reserved key `forms`.
  'publicAccess.forms',
  // An outbox kind's consent purpose, and the kinds whose template prints a survey's link.
  'outbox.purposes',
  'outbox.surveyLinks',
  // The column of a table opened to forms that a form's fixed "Source" value goes into.
  'publicAccess.forms.source',
  // An add-on's live chat: the tables that hold its conversations, messages, answers and the answerer's choices.
  'addOn.chat',
  // A table an app opens to a chat's question left outside hours, through an entry under the reserved key `chat`.
  'publicAccess.chat',
  // An add-on's landing pages: the tables that hold its pages and its funnels.
  'addOn.landing',
  // The format a landing pages add-on writes its pages in: the site format's landing profile.
  'addOn.landing.format',
  // An add-on step's person input and its fields, a record input named by a unique column and held to some rows, a
  // choice's help line, and the rule record's own table and key as tokens.
  'step.person',
  'step.recordBy',
  'step.recordWhere',
  'step.help',
  'step.recordTokens',
  // An add-on's entry held to the rows of the app whose key serves it; a copy of a person on an add-on's table; an add-on's
  // own rows let go some days after a moment of theirs.
  'publicAccess.appColumn',
  'publicAccess.heldBy',
  'publicAccess.forget.copies',
  'people.addOnCopies',
  'table.expire',
  // Who holds a row of value: what "delete my details" keeps while it is worth something.
  'table.holders',
  // A link filled with the band a number falls in; a date so many working days on; a formula rounded up or down.
  'column.band',
  'stamp.addWorkingDays',
  'formula.ceilFloor',
  // Whether an order line's design may be ordered: the line table's rule, and the add-on's side of it.
  'table.check',
  'addOn.checker',
  // A panel an add-on draws on the record pages of the tables that link into one of its own.
  'addOn.panels',
  // A guest's file uploaded into a file column through a public entry: the entry's list, the column's rule for it; a
  // column that takes TIFF, or files past the 25 MiB a column took before.
  'publicAccess.uploads',
  'file.upload',
  'file.tiff',
  'file.large',
  // A file column that takes a cleaned SVG, a model (GLB, STL, 3MF) or a web font (WOFF2); an entry's product assets,
  // loaded by every visitor's browser.
  'file.assetKinds',
  'publicAccess.assets',
  // An add-on's link key opening its row as the row's own link, which may change it while it is in a state; an add-on's
  // read for a session the app's own sign-in opened; a copy of a person's other details (a design's words, in JSON).
  'publicAccess.ownLink',
  'publicAccess.sessionRead',
  'people.copyDetails',
  // An add-on's own link removing its row (a shopper deleting their own draft) while it is in a state.
  'publicAccess.ownDelete',
  // An app role given a page or a record panel of an add-on the app names (`page:@customiser-line:view`).
  'roles.addOnPages',
  // An agreement on how many characters a text has (a line's lettering at most its product's limit).
  'agrees.length',
  // A copy of a person one or two links further into an add-on (a design's versions, and their files).
  'people.addOnCopyFrom',
  // A picture from a row's file column in an email (`email.image` with `fileId: "{{job.photo}}"`).
  'email.rowPicture',
  // A role's grant on an add-on's table that reads its personal columns or removes rows, or more than twelve such grants.
  'roles.addOnActions',
  // An add-on's `appGrants` that allows reading personal columns or removing rows, or adding and changing rows of a table
  // a ledger's code writes.
  'appGrants.more',
  // An app role that finds, downloads and erases a person's data (`privacy:@:people`).
  'roles.privacyPeople',
  // An app role that gives back the money paid online for the app's own records (`payments:@:refund`).
  'roles.paymentsRefund',
  // An app role that books, cancels or declares customs for the app's own labels (`shipping:@:book`, `:cancel`, `:customs`).
  'roles.shippingGrants',
  // The columns a records page's list opens on, in order (`config.columns`).
  'config.columns',
  // An add-on kept once per server rather than installed per database.
  'addOn.scope',
  // A side that serves every install of its app (it sends the install it is).
  'frontend.instances',
  'frontend.embed',
  // A self-made app's page as a person arranged it, its shared views, and where the file was saved.
  'page.envelope',
  'page.views',
  'app.provenance',
  // A self-made app's icon.
  'app.icon',
  // The site template a remix was copied from.
  'app.remix',
  // The other apps a self-made app needs on its database, and its part that is the whole deployment's.
  'apps.requires',
  'instance',
  // A time of day, a decimal's places in all, a column kept off forms, an int read as a yes or a no.
  'column.time',
  'column.precision',
  'column.hidden',
  'column.yesNo',
  // A self-made app's column under the name it has in its own database (`orderDate`), not snake_case.
  'column.name',
  // A link's own name, a link Adminium does not show, a link no foreign key keeps.
  'relation.label',
  'relation.remove',
  'relation.noConstraint',
  // A table left out of Adminium, a people table whose existing customers were mailed, a posting kept switched off.
  'table.exclude',
  'table.existingCustomers',
  'table.switchedOff',
  // A self-made app's table under the real name a person gave it, and in its own Postgres schema.
  'table.name',
  'table.schema',
  // An answer's line under it.
  'optionList.description',
  // A mail's kind, what it is for, its own brand, and the package's files it carries.
  'email.kind',
  'email.category',
  'email.brand',
  'email.attachments',
  // A rule's call to a web address, its drawing of a document, its mail to addresses the owner types, a marketing
  // mail's purpose, and a record rule that also notices rows written around Adminium.
  'automations.webhook',
  'automations.documentRender',
  'automations.fixedAddress',
  'automations.purpose',
  'automations.watch',
  // A document's own options, the change that draws it, and where it goes once drawn.
  'documents.options',
  'documents.trigger',
  'documents.deliver',
  // What only a file made on an Adminium carries: its report documents, invoice layouts, scheduled reports and payments.
  'reports',
  'invoiceLayouts',
  'scheduledReports',
  'payments',
  // A public entry of such a file: a row replaced, removed or written many at a time, and its own address, pages, rate and reply.
  'publicAccess.put',
  'publicAccess.delete',
  'publicAccess.batch',
  'publicAccess.path',
  'publicAccess.pagination',
  'publicAccess.rateLimit',
  'publicAccess.response',
  // A shopper's lists on a list anyone reads: filters, search, order, a filter through another list, a count; and an
  // entry's own pages from any file, not only one made on an Adminium.
  'publicAccess.filterable',
  'publicAccess.searchable',
  'publicAccess.orderable',
  'publicAccess.via',
  'publicAccess.count',
  'publicAccess.appPagination',
  // A rule's condition that asks an add-on's words about a row the record links to.
  'automations.words',
  // A customer's review of a row, kept by an add-on; the add-on's tables of reviews; an app's role held to its app's rows.
  'table.review',
  // Whether a reviewed row's person proved who they are: a row's own link reviews only a proved one.
  'table.review.proved',
  // A booking's clean-up time, the times a person is away, how "anyone" is given a person, whose hours cap whose, and who the window holds.
  'table.booking.buffer',
  'table.booking.busy',
  'table.booking.anyone',
  'table.booking.hours.within',
  'table.booking.windowFor',
  'table.booking.placedFrom',
  // A review link only the review mails carry; a calendar entry on a booking and on a mail; a public box that says no;
  // a studio's cancel refunded whoever pressed it.
  'outbox.reviewLinks',
  'table.booking.calendar',
  'emailTemplate.calendar',
  'publicAccess.consent.no',
  'payments.refundOnStaff',
  // A public tick that counts only once the person confirms it by a click in a mail (double opt-in).
  'publicAccess.consent.confirm',
  // Bookings out to, and busy times in from, each person's connected calendar.
  'table.booking.sync',
  'addOn.reviews',
  'appGrants.appColumn',
  // A new row that moves the earlier rows sharing its link on (a proof sent again).
  'states.supersedes',
  // Words of a sample FILE, not of the manifest: an app's rows for an add-on that ship files of their own, and
  // a sample that gives an SVG or a model to a column of product assets. `installFloorWords` cannot see them;
  // the app check reads the sample files and holds the floor to them.
  'sampleData.addOns.assets',
  'sampleData.productAssets',
  // A form's reference picker narrowed by another field of the same form (an order line among the chosen order's).
  'form.referenceScope',
  // A stamp that never moves its date earlier than the one the column holds.
  'stamp.notEarlier',
  // Other states a new row may be made in (an order made already waiting for its payment).
  'states.starts',
  // A public entry open only while a choice in the settings row holds some values.
  'publicAccess.requireSettingIn',
  // Payable tables in a catalog app's own file, and what a payable says beyond the payments screen's mapping:
  // when a row may be paid, where the customer comes back, who sends the receipt, the columns only a payment fills.
  'payments.appPayables',
  'payments.payableExtras',
  // A timed move that waits while a payment for the row is on its way.
  'states.waitsForPayment',
  // A public create that answers the new row's pay link.
  'publicAccess.pay',
  // A move refused while a payment for the row is on its way.
  'states.noPaymentInFlight',
  // A public entry open only while the app takes payments online for its table (or only while it does not).
  'publicAccess.requirePayments',
  // An outbox producer queued only while payments are on (or off) for the row its message is about.
  'outbox.producerPayments',
  // More than 24 outbox producers (up to 32).
  'outbox.manyProducers',
  // Further plain columns an online payment's move to paid writes (a ticket order's paid_method).
  'payments.statusSet',
  // Where an add-on finds companies and people: its sources, each with its hosts and its key; the contract they answer
  // by; the add-on's tables for what they found; and where a company's details go on an app's companies table.
  'addOn.sources',
  'provides.lead-source',
  'addOn.leads',
  'people.lead',
  // A person's copy on a kept table that is not part of the record, erased with them all the same.
  'people.copyEvenIfKept',
  // A person's copy on a row reached through its parent rows (an order line, through its order).
  'people.copyThroughParents',
  // A record action Adminium's own record page shows on a kind of declared table (a companies table's "Fill in details").
  'addOn.slots.on',
  // Where an app's orders keep what a carrier needs: without it, the engine calls no real carrier for the app.
  'shipping',
  // Where an order's goods are, for a parcel that leaves the shop's country.
  'shipping.customs',
  // The values that leave a line out of a declaration, and the order column that stops one while a refund stands.
  'shipping.customs.lineUnless',
  'shipping.customs.refunded',
  // An add-on whose people each connect their own outside account, and the app's table those people are rows of.
  'addOn.connect.accounts',
  'table.connectedAccounts',
  // An app role that connects, sends a link for or disconnects a row's outside account.
  'roles.accounts',
  // An app's text messages: their templates, a kind sent as a text, the person's mobile, a text a customer is waiting
  // for, a person known by phone, and a public form's own unticked box for texts.
  'textTemplates',
  'outbox.channels',
  'outbox.recipient.phone',
  'outbox.waiting',
  'people.phone',
  'publicAccess.textConsent',
  // The setting an app's automatic texts name the business by (a neutral name for a sensitive practice), the
  // number a text kind goes to when it is the one typed on the row it is about, and a column for each text's reason code.
  'outbox.settings.textName',
  'outbox.recipient.textPhone',
  'outbox.columns.textReason',
  // A rule's step that sends one of those templates as a text.
  'automations.text',
  // A saved copy of the mail that asks a person to confirm marketing texts (double opt-in).
  'instance.textMarketingConfirm',
  // Whether staff read the texts customers send back, and an app role that reads or answers the app's conversations.
  'textReplies',
  'roles.texts',
  // The legal texts an app shows, kept by Adminium per install, and where an earlier version of the app kept them.
  'legal',
  'legal.import',
  // An app role that writes and publishes its own install's legal texts and business.
  'roles.legalEdit',
  // The legal texts an order was placed under, kept as a version's id (`rules.legalVersion`).
  'column.legalVersion',
  // The most messages of a kind one install sends in a day; past it they wait to be released.
  'outbox.dailyCap',
  // Blocks every copy of a mail carries, an operator's edited copy too.
  'emailTemplates.mustCarry',
  // A table an app opens to its site, through an entry under the reserved key `site`.
  'publicAccess.site',
  // A look at one row of an entry anyone reads, counted for the Visitors tab ("Product views").
  'publicAccess.counted',
] as const;
export type ManifestWordName = (typeof INSTALL_FLOOR_WORD_NAMES)[number];

/**
 * The words that came after the install floor, each with the first Adminium
 * that reads it. Every other word is read from the install floor on. The
 * release before one of these refuses it as an unknown key, or as a rule it
 * forbids, so a manifest that uses one declares this floor instead.
 */
export const WORD_FLOORS: Readonly<Partial<Record<ManifestWordName, string>>> = {
  'column.addOnLink.default': '0.3.19',
  'roles.writableFrom': '0.3.19',
  // A step an add-on gives to Automations, and a rule that uses one.
  'addOn.steps': '0.3.22',
  // What an add-on tells the assistant: what its tables are, and questions for its pages.
  'addOn.assistant': '0.3.22',
  'automations.addOnStep': '0.3.22',
  // What a template writes when a value is missing: a block tied to a value, a backup after a bar.
  'email.showWhen': '0.3.22',
  'placeholder.backup': '0.3.22',
  // An app with a phone side: the side `mobile`, kind `expo`.
  'frontend.mobile': '0.3.26',
  // Whose a row is: a column that holds a staff member, the ways people belong to a table's rows,
  // a table read by those people alone, and a role whose read, update or delete reaches only some rows.
  'column.staff': '0.3.28',
  'table.belongs': '0.3.28',
  'table.private': '0.3.28',
  // A table only a role naming it reaches, and one whose every open is logged first. Plan 81: the release round sets the real floor.
  'table.access': '0.3.80',
  'table.readLog': '0.3.80',
  // A row hung on a private row, reached by a person that private row's own `belongs` names.
  'belongs.throughPrivate': '0.3.35',
  // A table built on a shape holding its create to a condition on a column the app added.
  'shape.create': '0.3.35',
  // What an app's role may be given of an add-on's table: the add-on's ceiling, cut to at every grant.
  'table.appGrants': '0.3.28',
  'roles.rows': '0.3.28',
  // An action that names several reaches, any one enough (every won deal, or an open one the person is listed on);
  // a listing that counts only while a column of it holds some values, or is empty.
  'rows.several': '0.3.28',
  'listing.while': '0.3.28',
  // A record's button that hands the row to anybody: the one write a role limited to its own rows names a colleague in.
  'states.handOver': '0.3.28',
  // A total that is the newest child row's value, not a sum or a count (a deal's amount from its last sent quote).
  'rollup.latest': '0.3.28',
  // Sample data that brings its own people and teams, and rows that name them.
  'sampleData.people': '0.3.28',
  // An app's starting rows: written once by its install, into tables that are still empty.
  'app.seeds': '0.3.28',
  // A row takes a resource for a time: no two overlap, within the resource's hours.
  'table.occupies': '0.3.28',
  // A running number the app's sample rows may take: the next real row follows them.
  'sequence.sample': '0.3.28',
  // The parts of an app its owner switches on and off, and everything that names one.
  'app.modules': '0.3.28',
  // A role's name in other languages.
  'roles.names': '0.3.28',
  // The app shows maps: its install asks whether they are shown.
  'app.maps': '0.3.28',
  // What an app keeps and for how long. Plan 81: the release round sets the real floor.
  'app.recordClasses': '0.3.80',
  // A rule that tells the person a staff column of its record names.
  'automations.staffRecipient': '0.3.28',
  // A row visited once for each spell it matches.
  'automations.perSpell': '0.3.28',
  // A notice told at once, also in a person's quiet hours.
  'automations.urgent': '0.3.28',
  // A summary for each person, of the rows that are theirs.
  'automations.digest': '0.3.28',
  // A section of a summary: the rows of the people its reader leads, a column added up, a line a person, a sum against a target.
  'digest.reach': '0.3.28',
  'digest.sum': '0.3.28',
  'digest.by': '0.3.28',
  'digest.target': '0.3.28',
  // A section held to the rows of this year, or of the last days, by a date column on the business's calendar.
  'digest.within': '0.3.35',
  // A row a step makes, read by a later step.
  'automations.stepName': '0.3.28',
  // More rules than a manifest could ship before (twelve).
  'automations.many': '0.3.28',
  // A reply that goes to the person a staff column of the row names: a rule's email, an outbox producer's message.
  'automations.replyTo': '0.3.28',
  // A notice to whoever leads a team the person a staff column names is in, and to roles when there is nobody.
  'automations.lead': '0.3.28',
  // A notice to a lead with no roles told when there is none: nobody is, and the run says so (a release before refused it).
  'automations.leadAlone': '0.3.35',
  // A notice or an e-mail to the people a table lists against the record, of them only who can open it when it goes.
  'automations.listed': '0.3.28',
  // A rule's text or its e-mail naming the person a staff column names; a rule's e-mail to a person carrying the record's address.
  'automations.staffName': '0.3.28',
  'automations.recordUrl': '0.3.28',
  // A rule run by a change reads its record as it was before it.
  'automations.was': '0.3.28',
  // An amount of time a condition reads from a column of the app's settings row.
  'automations.settingAmount': '0.3.28',
  // A value a step writes read from a column of the app's settings row; a day so many days after a date of the record, or after now.
  'automations.settingValue': '0.3.28',
  'automations.daysAfter': '0.3.28',
  'automations.settingElse': '0.3.29',
  // When the relay accepted a message, the proof a mail left. Plan 81: the release round sets the real floor.
  'outbox.relayAcceptedAt': '0.3.80',
  'outbox.replyTo': '0.3.28',
  'outbox.onDelete': '0.3.28',
  // A text column in which people are mentioned.
  'column.mentions': '0.3.28',
  // A json column that holds a position on the map, read and checked on every write; one that holds an area.
  'column.place': '0.3.28',
  'column.area': '0.3.28',
  // A foreign key that may name only a row meeting some conditions (a price-list line still offered).
  'column.linkable': '0.3.28',
  // Such a link whose named row must hold what the row written holds (a visit's contact of the visit's deal's company).
  'linkable.same': '0.3.28',
  // A column that holds files a signed-in person uploaded for it: their kinds, their size, how many.
  'column.file': '0.3.28',
  // A board whose columns an app names: the rows of a table, or the values of an enum it picks.
  'config.board': '0.3.28',
  // A board's toolbar: the server's total of every card the reader reaches, and a filter by the person a staff column names.
  'board.toolbar': '0.3.35',
  // A second number or money line on a board's card, with its short label (a deal's weighted value).
  'board.secondAmount': '0.3.35',
  // What a card's days are, after the figure ("12 days in stage").
  'board.daysLabel': '0.3.35',
  // A move refused once a date of its row has passed, for every writer.
  'states.notPast': '0.3.28',
  // A new child row moves its parent to a state by the parent's own move (a job signed off by the sign-off made on site).
  'states.moveOnCreate': '0.3.30',
  // A column a public write must fill only with some values of another, and may write at no other time.
  'publicAccess.requiresWhen': '0.3.28',
  // Where a table's record opens on the app's own staff side: read by notices, their e-mails and search.
  'frontend.records': '0.3.28',
  // A page kept off the sidebar, and an entry of the app's section that is not a page.
  'nav.offRail': '0.3.28',
  'navLinks': '0.3.28',
  // An app's e-mail that names the person a staff column names (`{{visit.rep_id.name}}`): a release before fails the message.
  'outbox.staffName': '0.3.28',
  // A dashboard card of a part of the app, its column headings in the reader's language, and a link to one screen of the staff side.
  'card.module': '0.3.28',
  'card.columnLabels': '0.3.28',
  'link.staffPath': '0.3.28',
  // When, and by whom, a column may change: from some values, while another holds one, by or never by a person the row names.
  'column.changes': '0.3.35',
  // A change a role's reach leaves to everybody but the person a staff column of the row names (a manager's own target).
  'rows.notBy': '0.3.35',
  // A reach of a child table judged by a staff column of the row it hangs off (a manager's visits of the deals her team owns).
  'rows.via': '0.3.35',
  // A change a role's reach does not count a listing for (a helper on a deal reads it and changes nothing of it).
  'rows.notThrough': '0.3.36',
  // A hand-over that moves the old owner's child rows with the record, in the same write (a deal's booked visits).
  'states.carries': '0.3.35',
  // A removal's reason, and a removed row's history read through a row it linked to; a column whose earlier values only the audit log keeps.
  'table.removal': '0.3.35',
  'column.history': '0.3.35',
  // A number or a time of day kept on one side of another column, an end at most so many days after a start (a release before refuses all but dates).
  'bounds.other': '0.3.35',
  // A new row's moment not before now.
  'bounds.now': '0.3.35',
  // A stamp that is always the server's, on every door, for every writer.
  'stamp.strict': '0.3.35',
  // A stamp beside `requiredWhen`: stamped on a person's save, asked of a brought line (a release before refuses the pair).
  'requiredWhen.stamp': '0.3.35',
  // Each outbox kind's class beside its template, and a rule's e-mail to the record's own address marked marketing or service:
  // from this release on every one says which (see `mail-class.ts`).
  'outbox.classes': '0.3.38',
  'automations.emailClass': '0.3.38',
  // An app's people tables: their address, name, consent and copies, read by e-mail to contacts and a person's data.
  'people': '0.3.38',
  // A table whose rows the law keeps: an erasure leaves them and says why.
  'table.keep': '0.3.38',
  // A stranger's consent tick on a public entry: the row's bool, its purpose, the sentence shown and its version.
  'publicAccess.consent': '0.3.38',
  // More rules than a manifest could ship before (twenty-four, now thirty-two).
  'automations.more': '0.3.38',
  // An add-on's forms, which the engine draws and takes answers for, and a table an app opens to them.
  'addOn.forms': '0.3.40',
  'publicAccess.forms': '0.3.40',
  // An outbox kind sent for a consent purpose (a survey invitation skips a "no" to surveys, even as service mail), and a
  // kind whose template prints a survey's link, filled when it goes.
  'outbox.purposes': '0.3.40',
  'outbox.surveyLinks': '0.3.40',
  // The column of a table opened to forms that a form's fixed "Source" value goes into (an enquiry's "From form").
  'publicAccess.forms.source': '0.3.41',
  // An add-on's live chat, which the engine keeps for a stranger, and a table an app opens to a question left outside hours.
  'addOn.chat': '0.3.64',
  'publicAccess.chat': '0.3.64',
  // An add-on's landing pages, which the engine draws for a stranger and whose publish it seals, and its funnels.
  'addOn.landing': '0.3.65',
  // A step about a person (the rule record, or one link of it): their address, name, language, company, table and key.
  'step.person': '0.3.41',
  // A record input that names its row by a unique column (a survey by its slug), and the rows it may pick (only live ones).
  'step.recordBy': '0.3.41',
  'step.recordWhere': '0.3.41',
  // A line under an input, and under each of a choice's options (the rule editor then draws them as cards).
  'step.help': '0.3.41',
  // The rule record's stored table name and its key, as an add-on's record tab and a survey's invitation keep them.
  'step.recordTokens': '0.3.41',
  // An add-on's entry on each app's key held to that app's rows, a person's copy kept on an add-on's table, and an add-on's
  // rows that expire. The release that reads them is the one that holds an add-on's foreign keys to its own tables
  // (`HOST_REFERENCES_FLOOR` in `schema.ts`, moved with it at the release).
  'publicAccess.appColumn': '0.3.43',
  'publicAccess.heldBy': '0.3.71',
  'publicAccess.forget.copies': '0.3.71',
  'addOn.framedPage': '0.3.71',
  'lookup.held': '0.3.71',
  'adjuster.vouchers.held': '0.3.71',
  'people.addOnCopies': '0.3.43',
  'table.expire': '0.3.43',
  'table.holders': '0.3.71',
  // The band a number falls in, a date counted in working days, and a formula's ceil and floor: read by the same release.
  'column.band': '0.3.43',
  'stamp.addWorkingDays': '0.3.43',
  'formula.ceilFloor': '0.3.43',
  // A design checked by an add-on inside the save, and an add-on's panel on a record page: read by the same release.
  'table.check': '0.3.43',
  'addOn.checker': '0.3.43',
  'addOn.panels': '0.3.43',
  // A guest's upload into an app's file column, TIFF, and file columns up to 100 MiB: read by the same release.
  'publicAccess.uploads': '0.3.43',
  'file.upload': '0.3.43',
  'file.tiff': '0.3.43',
  'file.large': '0.3.43',
  // A cleaned SVG, a model and a web font in a file column, and an entry's product assets: read by the same release.
  'file.assetKinds': '0.3.43',
  'publicAccess.assets': '0.3.43',
  // A guest's draft changed in place through its own link, a design read by its code inside a session, and a copy of
  // a person's words kept as JSON: read by the same release.
  'publicAccess.ownLink': '0.3.43',
  'publicAccess.sessionRead': '0.3.43',
  'people.copyDetails': '0.3.43',
  // A guest's own draft removed through its own link: read by the same release.
  'publicAccess.ownDelete': '0.3.43',
  // An app role given an add-on's page or panel: a release before refuses the grant as a page the app does not declare.
  'roles.addOnPages': '0.3.44',
  // A length agreement: a release before refuses the key.
  'agrees.length': '0.3.44',
  // A copy reached through the add-on's own links: a release before refuses the key.
  'people.addOnCopyFrom': '0.3.44',
  // A picture from a row's file column in an email: a release before leaves the picture out, or refuses a long name.
  'email.rowPicture': '0.3.45',
  // A release before refuses the actions, the thirteenth grant, and an app's grant it cannot place.
  'roles.addOnActions': '0.3.47',
  'appGrants.more': '0.3.47',
  'roles.privacyPeople': '0.3.47',
  'roles.paymentsRefund': '0.3.60',
  // A release before refuses the grant.
  'roles.shippingGrants': '0.3.72',
  // A release before ignores the key, and the list opens on the columns Adminium picks.
  'config.columns': '0.3.47',
  'addOn.scope': '0.3.49',
  'frontend.instances': '0.3.49',
  // Screens a listed website may frame: a release before refuses the key.
  'frontend.embed': '0.3.71',
  // What a file saved from a dashboard carries, and the fields its tables and mails need: a release before refuses each key.
  'page.envelope': '0.3.49',
  'page.views': '0.3.49',
  'app.provenance': '0.3.49',
  'app.icon': '0.3.49',
  'apps.requires': '0.3.49',
  'instance': '0.3.49',
  'column.time': '0.3.49',
  'column.precision': '0.3.49',
  'column.hidden': '0.3.49',
  'column.yesNo': '0.3.49',
  'column.name': '0.3.49',
  'relation.label': '0.3.49',
  'relation.remove': '0.3.49',
  'relation.noConstraint': '0.3.49',
  'table.exclude': '0.3.49',
  'table.existingCustomers': '0.3.49',
  'table.switchedOff': '0.3.49',
  'table.name': '0.3.49',
  'table.schema': '0.3.49',
  'optionList.description': '0.3.49',
  'email.kind': '0.3.49',
  'email.category': '0.3.49',
  'email.brand': '0.3.49',
  'email.attachments': '0.3.49',
  // A rule's webhook, document, typed addresses, purpose and watch: a release before refuses the keys.
  'automations.webhook': '0.3.49',
  'automations.documentRender': '0.3.49',
  'automations.fixedAddress': '0.3.49',
  'automations.purpose': '0.3.49',
  'automations.watch': '0.3.49',
  // A document's options, trigger and delivery: a release before refuses the keys.
  'documents.options': '0.3.49',
  'documents.trigger': '0.3.49',
  'documents.deliver': '0.3.49',
  // A file's reports, invoice layouts, scheduled reports and payments: a release before refuses the blocks.
  'reports': '0.3.49',
  'invoiceLayouts': '0.3.49',
  'scheduledReports': '0.3.49',
  'payments': '0.3.49',
  // A public entry's wider methods and its own address, pages, rate and reply: a release before refuses them.
  'publicAccess.put': '0.3.49',
  'publicAccess.delete': '0.3.49',
  'publicAccess.batch': '0.3.49',
  'publicAccess.path': '0.3.49',
  'publicAccess.pagination': '0.3.49',
  'publicAccess.rateLimit': '0.3.49',
  'publicAccess.response': '0.3.49',
  // A new row moves the earlier rows sharing its link: a release before refuses the key.
  'states.supersedes': '0.3.50',
  // A release before adds an add-on section with none of its files (its rows that name one are refused), and
  // gives a sample's file to a picture column only.
  'sampleData.addOns.assets': '0.3.51',
  'sampleData.productAssets': '0.3.51',
  // A release before drops the key at install, and the picker offers every row.
  'form.referenceScope': '0.3.53',
  // A release before refuses the key.
  'stamp.notEarlier': '0.3.53',
  // A release before refuses the key (and a new row made outside `initial`), or the value list.
  'states.starts': '0.3.60',
  'publicAccess.requireSettingIn': '0.3.60',
  // A release before refuses payables from any file but a local one, and the keys it does not know.
  'payments.appPayables': '0.3.60',
  'payments.payableExtras': '0.3.60',
  'states.waitsForPayment': '0.3.60',
  'states.noPaymentInFlight': '0.3.62',
  'publicAccess.pay': '0.3.60',
  'publicAccess.requirePayments': '0.3.62',
  'outbox.producerPayments': '0.3.62',
  'outbox.manyProducers': '0.3.62',
  'payments.statusSet': '0.3.62',
  // A release before refuses the keys, and the contract as one it does not know (CONTRACT_UNKNOWN).
  'addOn.sources': '0.3.66',
  'provides.lead-source': '0.3.66',
  'addOn.leads': '0.3.66',
  'people.lead': '0.3.66',
  'people.copyEvenIfKept': '0.3.74',
  // A release before refuses a list as a copy's link.
  'people.copyThroughParents': '0.3.83',
  'addOn.slots.on': '0.3.66',
  'shipping': '0.3.72',
  // A release before refuses the key.
  'shipping.customs': '0.3.74',
  'shipping.customs.lineUnless': '0.3.74',
  'shipping.customs.refunded': '0.3.74',
  'addOn.connect.accounts': '0.3.71',
  'table.connectedAccounts': '0.3.71',
  'roles.accounts': '0.3.71',
  // A release before refuses the keys (and pages from a file not made on an Adminium).
  'publicAccess.filterable': '0.3.68',
  'publicAccess.searchable': '0.3.68',
  'publicAccess.orderable': '0.3.68',
  'publicAccess.via': '0.3.68',
  'publicAccess.count': '0.3.68',
  'publicAccess.appPagination': '0.3.68',
  'automations.words': '0.3.68',
  'table.review': '0.3.68',
  'table.review.proved': '0.3.70',
  'table.booking.buffer': '0.3.71',
  'recordTab.presence': '0.3.71',
  'table.booking.busy': '0.3.71',
  'table.booking.anyone': '0.3.71',
  'table.booking.hours.within': '0.3.71',
  'table.booking.windowFor': '0.3.71',
  'table.booking.placedFrom': '0.3.71',
  'outbox.reviewLinks': '0.3.71',
  'table.booking.calendar': '0.3.71',
  'emailTemplate.calendar': '0.3.71',
  'publicAccess.consent.no': '0.3.71',
  'payments.refundOnStaff': '0.3.71',
  'publicAccess.consent.confirm': CONSENT_CONFIRM_FLOOR,
  'table.booking.sync': '0.3.71',
  // A column that says who a row is about: a hand-over leaves it alone.
  'belongs.identity': LEAVE_MIN,
  // A table of leave requests: counted days, dated lots and the kept tables only Adminium writes.
  'table.leave': LEAVE_MIN,
  // The setting that switches HR's absence-by-team report on, and the Overview's figure by team with it.
  'table.leave.absenceByTeam': LEAVE_TEAM_MIN,
  // The app's own staff: who the door may invite, roles that follow the data, a link that may not loop.
  staffAccounts: LEAVE_MIN,
  // One file builds each person's rows: the people door's import.
  personImport: LEAVE_MIN,
  'roles.invitedByApp': LEAVE_MIN,
  'roles.followsFrom': LEAVE_MIN,
  'roles.peopleManage': LEAVE_MIN,
  'roles.leaveReport': LEAVE_MIN,
  'changes.notLoop': LEAVE_MIN,
  // A copy that names a person, emptied when its link is, so it never goes on naming them.
  'copy.clearsWithLink': LEAVE_MIN,
  // A date a followed copy moves, worked out again with it (a checklist task's due date, when its list's date moves).
  'stamp.follows': LEAVE_MIN,
  // A row made from a template gets the template's tasks, in the same write (a joiner's checklist).
  'table.fromTemplate': LEAVE_MIN,
  // A read-logged table's holders told each morning how many rows run out soon, and the first date (a confidential document's expiry).
  'table.expiryNotice': LEAVE_MIN,
  'addOn.reviews': '0.3.68',
  'appGrants.appColumn': '0.3.68',
  textTemplates: SMS_WORDS_FLOOR,
  'outbox.channels': SMS_WORDS_FLOOR,
  'outbox.recipient.phone': SMS_WORDS_FLOOR,
  'outbox.waiting': SMS_WORDS_FLOOR,
  'outbox.settings.textName': SMS_WORDS_FLOOR,
  'outbox.recipient.textPhone': SMS_WORDS_FLOOR,
  'outbox.columns.textReason': SMS_WORDS_FLOOR,
  'people.phone': SMS_WORDS_FLOOR,
  'publicAccess.textConsent': SMS_WORDS_FLOOR,
  'automations.text': SMS_WORDS_FLOOR,
  'instance.textMarketingConfirm': SMS_WORDS_FLOOR,
  textReplies: SMS_WORDS_FLOOR,
  'roles.texts': SMS_WORDS_FLOOR,
  // The legal texts an app shows, kept by Adminium per install; where an earlier version kept them; an app role that writes its own.
  legal: LEGAL_FLOOR,
  'legal.import': LEGAL_FLOOR,
  'roles.legalEdit': LEGAL_FLOOR,
  // The order's legal texts, a producer's daily cap and a mail's must-carry blocks: the same release as the legal texts.
  'column.legalVersion': LEGAL_FLOOR,
  'outbox.dailyCap': LEGAL_FLOOR,
  'emailTemplates.mustCarry': LEGAL_FLOOR,
  // A landing pages add-on's pages in the site format: the release that reads and serves it.
  'addOn.landing.format': '0.3.96',
  // A table an app opens to its site: the release that reserved `site` (`SITE_KEY_FLOOR` in `public-access.ts`).
  'publicAccess.site': '0.3.95',
  // The credit of a remix of a site template: the same release as sites.
  'app.remix': '0.3.95',
  // A look at one row of an entry counted (`COUNTED_FLOOR` in `public-access.ts`).
  'publicAccess.counted': '0.3.98',
};

/** The kinds of file a column takes from the release that cleans SVG and reads models and fonts whole (`ASSET_FILE_KINDS`). */
const ASSET_KINDS: ReadonlySet<string> = new Set(['svg', 'glb', 'stl', '3mf', 'woff2']);

/** Whether a formula, at any depth, rounds up or down (`ceil`, `floor`). */
function roundsUpOrDown(node: unknown): boolean {
  if (Array.isArray(node)) return node.some(roundsUpOrDown);
  if (!isDoc(node)) return false;
  return Object.entries(node).some(([key, value]) => key === 'ceil' || key === 'floor' || roundsUpOrDown(value));
}

/** Every word of `document` that needs the install floor, in document order. */
export function installFloorWords(document: unknown): ManifestWord[] {
  if (!isDoc(document)) return [];
  const out: ManifestWord[] = [];
  const addOn = document['kind'] === 'add-on';
  const schema = isDoc(document['requiredSchema']) ? document['requiredSchema'] : {};

  if (addOn) {
    for (const block of ADD_ON_INSTALL_BLOCKS) {
      if (document[block] !== undefined) out.push({ word: block, path: block });
    }
    if (schema['prefixed'] === true) out.push({ word: 'requiredSchema.prefixed', path: 'requiredSchema.prefixed' });
    const block = isDoc(document['addOn']) ? document['addOn'] : {};
    if (block['settingsTable'] !== undefined) out.push({ word: 'addOn.settingsTable', path: 'addOn.settingsTable' });
    if (block['framedPage'] !== undefined) out.push({ word: 'addOn.framedPage', path: 'addOn.framedPage' });
    if (block['ledgers'] !== undefined) out.push({ word: 'addOn.ledgers', path: 'addOn.ledgers' });
    if (block['adjuster'] !== undefined) out.push({ word: 'addOn.adjuster', path: 'addOn.adjuster' });
    if (isDoc(block['adjuster']) && isDoc(block['adjuster']['vouchers']) && block['adjuster']['vouchers']['held'] !== undefined) out.push({ word: 'adjuster.vouchers.held', path: 'addOn.adjuster.vouchers.held' });
    if (block['checker'] !== undefined) out.push({ word: 'addOn.checker', path: 'addOn.checker' });
    if (block['panels'] !== undefined) out.push({ word: 'addOn.panels', path: 'addOn.panels' });
    if (block['words'] !== undefined) out.push({ word: 'addOn.words', path: 'addOn.words' });
    if (block['recordTabs'] !== undefined) out.push({ word: 'addOn.recordTabs', path: 'addOn.recordTabs' });
    if (Array.isArray(block['recordTabs'])) {
      block['recordTabs'].forEach((tab: unknown, index) => {
        if (isDoc(tab) && tab['presence'] !== undefined) out.push({ word: 'recordTab.presence', path: `addOn.recordTabs.${String(index)}.presence` });
      });
    }
    // Pages that also need the data kit.
    if (block['hostApi'] === 2) out.push({ word: 'addOn.hostApi.2', path: 'addOn.hostApi' });
    if (block['lookUp'] !== undefined) out.push({ word: 'addOn.lookUp', path: 'addOn.lookUp' });
    if (block['steps'] !== undefined) out.push({ word: 'addOn.steps', path: 'addOn.steps' });
    if (block['assistant'] !== undefined) out.push({ word: 'addOn.assistant', path: 'addOn.assistant' });
    if (block['forms'] !== undefined) out.push({ word: 'addOn.forms', path: 'addOn.forms' });
    if (block['chat'] !== undefined) out.push({ word: 'addOn.chat', path: 'addOn.chat' });
    if (block['landing'] !== undefined) out.push({ word: 'addOn.landing', path: 'addOn.landing' });
    if (isDoc(block['landing']) && block['landing']['format'] !== undefined) out.push({ word: 'addOn.landing.format', path: 'addOn.landing.format' });
    if (block['reviews'] !== undefined) out.push({ word: 'addOn.reviews', path: 'addOn.reviews' });
    if (block['scope'] !== undefined) out.push({ word: 'addOn.scope', path: 'addOn.scope' });
    if (block['sources'] !== undefined) out.push({ word: 'addOn.sources', path: 'addOn.sources' });
    if (isDoc(block['connect']) && block['connect']['accounts'] !== undefined) out.push({ word: 'addOn.connect.accounts', path: 'addOn.connect.accounts' });
    if (block['leads'] !== undefined) out.push({ word: 'addOn.leads', path: 'addOn.leads' });
    // A fill the generated record page draws: the kind of table it acts on, and its words and icon.
    list(block['slots']).forEach((fill, f) => {
      if (isDoc(fill) && (fill['on'] !== undefined || fill['label'] !== undefined || fill['labels'] !== undefined || fill['icon'] !== undefined)) {
        out.push({ word: 'addOn.slots.on', path: `addOn.slots.${String(f)}.on` });
      }
    });
    // A contract named after the release that knows it: an older one would call it unknown, not name the release.
    list(block['provides']).forEach((entry, p) => {
      if (isDoc(entry) && entry['contract'] === 'lead-source') out.push({ word: 'provides.lead-source', path: `addOn.provides.${String(p)}.contract` });
    });
    // A step's person, its record named by a column and filtered, a choice's help line, and the record's own table and key.
    list(block['steps']).forEach((step, s) => {
      if (!isDoc(step)) return;
      const at = `addOn.steps.${String(s)}`;
      list(step['inputs']).forEach((input, i) => {
        if (!isDoc(input)) return;
        if (input['kind'] === 'person') out.push({ word: 'step.person', path: `${at}.inputs.${String(i)}.kind` });
        if (input['by'] !== undefined) out.push({ word: 'step.recordBy', path: `${at}.inputs.${String(i)}.by` });
        if (input['where'] !== undefined) out.push({ word: 'step.recordWhere', path: `${at}.inputs.${String(i)}.where` });
        if (input['help'] !== undefined) out.push({ word: 'step.help', path: `${at}.inputs.${String(i)}.help` });
        if (list(input['options']).some((option) => isDoc(option) && option['help'] !== undefined)) out.push({ word: 'step.help', path: `${at}.inputs.${String(i)}.options` });
      });
      const writes = isDoc(step['writes']) && isDoc(step['writes']['values']) ? step['writes']['values'] : {};
      for (const [column, value] of Object.entries(writes)) {
        if (isDoc(value) && value['person'] !== undefined) out.push({ word: 'step.person', path: `${at}.writes.values.${column}` });
        if (isDoc(value) && (value['token'] === 'recordTable' || value['token'] === 'recordKey')) out.push({ word: 'step.recordTokens', path: `${at}.writes.values.${column}` });
      }
    });
    // Its link key opening a row as the row's own link; a read for a session of the app's own sign-in.
    list(document['publicAccess']).forEach((entry, e) => {
      if (!isDoc(entry)) return;
      if (isDoc(entry['claim']) && entry['claim']['own'] === true) out.push({ word: 'publicAccess.ownLink', path: `publicAccess.${String(e)}.claim.own` });
      if (Array.isArray(entry['methods']) && entry['methods'].includes('DELETE')) out.push({ word: 'publicAccess.ownDelete', path: `publicAccess.${String(e)}.methods` });
      if (entry['level'] !== undefined && entry['claim'] === undefined && entry['claimedBy'] === undefined && entry['visibleWith'] === undefined) {
        out.push({ word: 'publicAccess.sessionRead', path: `publicAccess.${String(e)}.level` });
      }
    });
    // An amount Adminium decides for a ledger's action (what a card may pay).
    list(block['ledgers']).forEach((ledger, l) => {
      for (const [name, action] of Object.entries(isDoc(ledger) && isDoc(ledger['actions']) ? ledger['actions'] : {})) {
        if (isDoc(action) && action['decides'] !== undefined) out.push({ word: 'ledger.decides', path: `addOn.ledgers.${String(l)}.actions.${name}.decides` });
      }
    });
  } else {
    // An app has always had the other blocks: these two it has only since the install floor.
    if (document['automations'] !== undefined) out.push({ word: 'automations', path: 'automations' });
    if (isDoc(document['sampleData']) && document['sampleData']['addOns'] !== undefined) out.push({ word: 'sampleData.addOns', path: 'sampleData.addOns' });
    for (const key of ['people', 'teams'] as const) {
      if (isDoc(document['sampleData']) && document['sampleData'][key] !== undefined) out.push({ word: 'sampleData.people', path: `sampleData.${key}` });
    }
    if (document['modules'] !== undefined) out.push({ word: 'app.modules', path: 'modules' });
    if (document['maps'] !== undefined) out.push({ word: 'app.maps', path: 'maps' });
    if (document['recordClasses'] !== undefined) out.push({ word: 'app.recordClasses', path: 'recordClasses' });
    // Starting rows: a release before the floor takes the block and writes none of it.
    if (document['seeds'] !== undefined) out.push({ word: 'app.seeds', path: 'seeds' });
    // A phone side: a server that does not know the side refuses the whole manifest.
    list(document['frontends']).forEach((frontend, f) => {
      if (isDoc(frontend) && frontend['side'] === 'mobile') out.push({ word: 'frontend.mobile', path: `frontends.${String(f)}.side` });
      // Where a record opens on the side: a release before the floor refuses the key.
      if (isDoc(frontend) && frontend['records'] !== undefined) out.push({ word: 'frontend.records', path: `frontends.${String(f)}.records` });
      // A side that serves every install of its app.
      if (isDoc(frontend) && frontend['instances'] !== undefined) out.push({ word: 'frontend.instances', path: `frontends.${String(f)}.instances` });
      if (isDoc(frontend) && frontend['embed'] !== undefined) out.push({ word: 'frontend.embed', path: `frontends.${String(f)}.embed` });
    });
    // An entry of the app's section that is not a page.
    if (document['navLinks'] !== undefined) out.push({ word: 'navLinks', path: 'navLinks' });
    // A role's grant of a page that is not one of the app's own: an add-on's page or panel.
    const ownPages = new Set(list(document['pages']).flatMap((page) => (isDoc(page) && typeof page['ref'] === 'string' ? [page['ref']] : [])));
    list(document['roles']).forEach((role, r) => {
      list(isDoc(role) ? role['permissions'] : undefined).forEach((grant, g) => {
        const ref = typeof grant === 'string' ? /^page:@([a-z][a-z0-9-]*):view$/.exec(grant)?.[1] : undefined;
        if (ref !== undefined && !ownPages.has(ref)) out.push({ word: 'roles.addOnPages', path: `roles.${String(r)}.permissions.${String(g)}` });
        if (grant === 'privacy:@:people') out.push({ word: 'roles.privacyPeople', path: `roles.${String(r)}.permissions.${String(g)}` });
        if (grant === 'payments:@:refund') out.push({ word: 'roles.paymentsRefund', path: `roles.${String(r)}.permissions.${String(g)}` });
        if (typeof grant === 'string' && /^shipping:@:(book|cancel|customs)$/.test(grant)) out.push({ word: 'roles.shippingGrants', path: `roles.${String(r)}.permissions.${String(g)}` });
        if (typeof grant === 'string' && grant.startsWith('accounts:@:')) out.push({ word: 'roles.accounts', path: `roles.${String(r)}.permissions.${String(g)}` });
        if (grant === 'people:@:manage') out.push({ word: 'roles.peopleManage', path: `roles.${String(r)}.permissions.${String(g)}` });
        if (grant === 'leave:@:report') out.push({ word: 'roles.leaveReport', path: `roles.${String(r)}.permissions.${String(g)}` });
        if (grant === LEGAL_EDIT_GRANT) out.push({ word: 'roles.legalEdit', path: `roles.${String(r)}.permissions.${String(g)}` });
        if (typeof grant === 'string' && /^texts:@:(read|reply)$/.test(grant)) out.push({ word: 'roles.texts', path: `roles.${String(r)}.permissions.${String(g)}` });
      });
    });
    // What only a file made on an Adminium carries.
    for (const block of ['reports', 'invoiceLayouts', 'scheduledReports', 'payments'] as const) {
      if (document[block] !== undefined) out.push({ word: block, path: block });
    }
    // Payables any app carries, and what a payable says beyond the payments screen's mapping.
    const local = isDoc(document['publisher']) && document['publisher']['id'] === 'local';
    const payables = isDoc(document['payments']) ? list(document['payments']['payables']) : [];
    if (!local && payables.length > 0) out.push({ word: 'payments.appPayables', path: 'payments.payables' });
    const EXTRAS = ['shape', 'payableWhen', 'returnTo', 'receipt', 'onlyOnline', 'instantOnly', 'refunds', 'refundOn'];
    const PAYMENT_EXTRAS = ['paidAt', 'provider', 'approvalCode', 'last4', 'currency', 'refundedElsewhere', 'tip'];
    payables.forEach((payable, p) => {
      if (!isDoc(payable)) return;
      const payments = isDoc(payable['payments']) ? payable['payments'] : null;
      const status = isDoc(payable['status']) ? payable['status'] : null;
      const extra =
        EXTRAS.some((key) => payable[key] !== undefined) ||
        (isDoc(payable['currency']) && payable['currency']['setting'] !== undefined) ||
        (status !== null && (status['from'] !== undefined || status['refundedFrom'] !== undefined)) ||
        (payments !== null && payments['kind'] === 'table' && (payments['date'] === undefined || PAYMENT_EXTRAS.some((key) => payments[key] !== undefined)));
      if (extra) out.push({ word: 'payments.payableExtras', path: `payments.payables.${String(p)}` });
      if (status !== null && status['set'] !== undefined) out.push({ word: 'payments.statusSet', path: `payments.payables.${String(p)}.status.set` });
      const refundOn = isDoc(payable['refundOn']) ? payable['refundOn'] : null;
      if (refundOn !== null && ((isDoc(refundOn['before']) && refundOn['before']['binds'] !== undefined) || list(refundOn['moves']).some((move) => isDoc(move) && list(move['by']).includes('staff')))) {
        out.push({ word: 'payments.refundOnStaff', path: `payments.payables.${String(p)}.refundOn` });
      }
    });
    // A row removed through a public entry of an app (an add-on's own link says `publicAccess.ownDelete`).
    list(document['publicAccess']).forEach((entry, e) => {
      if (isDoc(entry) && Array.isArray(entry['methods']) && entry['methods'].includes('DELETE')) out.push({ word: 'publicAccess.delete', path: `publicAccess.${String(e)}.methods` });
    });
    // The app's people tables.
    if (document['people'] !== undefined) out.push({ word: 'people', path: 'people' });
    list(document['people']).forEach((entry, e) => {
      list(isDoc(entry) ? entry['copies'] : undefined).forEach((copy, c) => {
        if (isDoc(copy) && copy['addOn'] !== undefined) out.push({ word: 'people.addOnCopies', path: `people.${String(e)}.copies.${String(c)}.addOn` });
        if (isDoc(copy) && copy['holds'] === 'details') out.push({ word: 'people.copyDetails', path: `people.${String(e)}.copies.${String(c)}.holds` });
        if (isDoc(copy) && copy['from'] !== undefined) out.push({ word: 'people.addOnCopyFrom', path: `people.${String(e)}.copies.${String(c)}.from` });
        if (isDoc(copy) && copy['evenIfKept'] !== undefined) out.push({ word: 'people.copyEvenIfKept', path: `people.${String(e)}.copies.${String(c)}.evenIfKept` });
        if (isDoc(copy) && Array.isArray(copy['via'])) out.push({ word: 'people.copyThroughParents', path: `people.${String(e)}.copies.${String(c)}.via` });
      });
      if (isDoc(entry) && entry['lead'] !== undefined) out.push({ word: 'people.lead', path: `people.${String(e)}.lead` });
      if (isDoc(entry) && entry['phone'] !== undefined) out.push({ word: 'people.phone', path: `people.${String(e)}.phone` });
    });
    if (document['shipping'] !== undefined) out.push({ word: 'shipping', path: 'shipping' });
    if (isDoc(document['shipping'])) {
      list(document['shipping']['orders']).forEach((order, o) => {
        if (!isDoc(order) || order['customs'] === undefined) return;
        out.push({ word: 'shipping.customs', path: `shipping.orders.${String(o)}.customs` });
        const customs = order['customs'];
        if (isDoc(customs) && isDoc(customs['lines']) && customs['lines']['unless'] !== undefined) out.push({ word: 'shipping.customs.lineUnless', path: `shipping.orders.${String(o)}.customs.lines.unless` });
        if (isDoc(customs) && customs['refunded'] !== undefined) out.push({ word: 'shipping.customs.refunded', path: `shipping.orders.${String(o)}.customs.refunded` });
      });
    }
  }

  // An agreement on a text's length, on an entry or on its child rows (two levels).
  list(document['publicAccess']).forEach((entry, e) => {
    if (isDoc(entry) && entry['pay'] !== undefined) out.push({ word: 'publicAccess.pay', path: `publicAccess.${String(e)}.pay` });
    if (isDoc(entry) && isDoc(entry['consent']) && entry['consent']['means'] !== undefined) out.push({ word: 'publicAccess.consent.no', path: `publicAccess.${String(e)}.consent.means` });
    if (isDoc(entry) && isDoc(entry['consent']) && entry['consent']['confirm'] !== undefined) out.push({ word: 'publicAccess.consent.confirm', path: `publicAccess.${String(e)}.consent.confirm` });
    if (isDoc(entry) && entry['textConsent'] !== undefined) out.push({ word: 'publicAccess.textConsent', path: `publicAccess.${String(e)}.textConsent` });
    if (isDoc(entry) && entry['requirePayments'] !== undefined) out.push({ word: 'publicAccess.requirePayments', path: `publicAccess.${String(e)}.requirePayments` });
    // A choice in the settings row that must hold one of some values.
    list(isDoc(entry) ? entry['requireSetting'] : undefined).forEach((setting, r) => {
      if (isDoc(setting) && setting['in'] !== undefined) out.push({ word: 'publicAccess.requireSettingIn', path: `publicAccess.${String(e)}.requireSetting.${String(r)}.in` });
    });
    const lengths = (holder: unknown, at: string): void => {
      if (!isDoc(holder)) return;
      list(holder['agrees']).forEach((agree, a) => {
        if (isDoc(agree) && agree['length'] !== undefined) out.push({ word: 'agrees.length', path: `${at}.agrees.${String(a)}.length` });
      });
      for (const [name, child] of Object.entries(isDoc(holder['children']) ? holder['children'] : {})) lengths(child, `${at}.children.${name}`);
    };
    lengths(entry, `publicAccess.${String(e)}`);
  });

  list(schema['tables']).forEach((table, t) => {
    if (!isDoc(table)) return;
    const at = `requiredSchema.tables.${String(t)}`;
    if (table['indexes'] !== undefined) out.push({ word: 'table.indexes', path: `${at}.indexes` });
    if (table['postings'] !== undefined) out.push({ word: 'table.postings', path: `${at}.postings` });
    if (table['adjust'] !== undefined) out.push({ word: 'table.adjust', path: `${at}.adjust` });
    if (table['check'] !== undefined) out.push({ word: 'table.check', path: `${at}.check` });
    if (table['review'] !== undefined) out.push({ word: 'table.review', path: `${at}.review` });
    if (isDoc(table['review']) && table['review']['proved'] !== undefined) out.push({ word: 'table.review.proved', path: `${at}.review.proved` });
    if (isDoc(table['booking'])) {
      const booking = table['booking'];
      for (const [name, word] of [['buffer', 'table.booking.buffer'], ['busy', 'table.booking.busy'], ['anyone', 'table.booking.anyone'], ['windowFor', 'table.booking.windowFor'], ['sync', 'table.booking.sync'], ['placedFrom', 'table.booking.placedFrom']] as const) {
        if (booking[name] !== undefined) out.push({ word, path: `${at}.booking.${name}` });
      }
      if (isDoc(booking['hours']) && isDoc(booking['hours']['own']) && booking['hours']['own']['within'] !== undefined) out.push({ word: 'table.booking.hours.within', path: `${at}.booking.hours.own.within` });
    }
    if (isDoc(table['booking']) && table['booking']['calendar'] !== undefined) out.push({ word: 'table.booking.calendar', path: `${at}.booking.calendar` });
    if (table['belongs'] !== undefined) out.push({ word: 'table.belongs', path: `${at}.belongs` });
    list(table['belongs']).forEach((way, w) => {
      if (isDoc(way) && isDoc(way['through']) && way['through']['while'] !== undefined) out.push({ word: 'listing.while', path: `${at}.belongs.${String(w)}.through.while` });
      if (isDoc(way) && way['identity'] !== undefined) out.push({ word: 'belongs.identity', path: `${at}.belongs.${String(w)}.identity` });
    });
    if (table['private'] !== undefined) out.push({ word: 'table.private', path: `${at}.private` });
    if (table['access'] !== undefined) out.push({ word: 'table.access', path: `${at}.access` });
    if (table['readLog'] !== undefined) out.push({ word: 'table.readLog', path: `${at}.readLog` });
    if (table['fromTemplate'] !== undefined) out.push({ word: 'table.fromTemplate', path: `${at}.fromTemplate` });
    if (table['expiryNotice'] !== undefined) out.push({ word: 'table.expiryNotice', path: `${at}.expiryNotice` });
    list(table['belongs']).forEach((way, w) => {
      if (!isDoc(way) || typeof way['column'] !== 'string' || way['person'] === undefined) return;
      const link = list(table['columns']).find((column) => isDoc(column) && column['ref'] === way['column']);
      const target = isDoc(link) ? link['references'] : undefined;
      const parent = list(schema['tables']).find((other) => isDoc(other) && other['ref'] === target);
      if (isDoc(parent) && parent['private'] !== undefined) out.push({ word: 'belongs.throughPrivate', path: `${at}.belongs.${String(w)}.person` });
    });
    if (table['builtOn'] !== undefined && isDoc(table['states']) && table['states']['create'] !== undefined) out.push({ word: 'shape.create', path: `${at}.states.create` });
    if (table['connectedAccounts'] !== undefined) out.push({ word: 'table.connectedAccounts', path: `${at}.connectedAccounts` });
    if (table['appGrants'] !== undefined) out.push({ word: 'table.appGrants', path: `${at}.appGrants` });
    if (isDoc(table['appGrants']) && table['appGrants']['appColumn'] !== undefined) out.push({ word: 'appGrants.appColumn', path: `${at}.appGrants.appColumn` });
    if (isDoc(table['appGrants'])) {
      const actions = list(table['appGrants']['actions']);
      // A table a ledger's code writes, by the add-on's own ledgers.
      const byLedger = addOn && isDoc(document['addOn']) && list(document['addOn']['ledgers']).some((ledger) => isDoc(ledger) && isDoc(ledger['writes']) && Object.prototype.hasOwnProperty.call(ledger['writes'], table['ref'] as string));
      if (actions.includes('read_pii') || actions.includes('delete') || (byLedger && (actions.includes('create') || actions.includes('update')))) out.push({ word: 'appGrants.more', path: `${at}.appGrants.actions` });
    }
    if (table['occupies'] !== undefined) out.push({ word: 'table.occupies', path: `${at}.occupies` });
    if (table['leave'] !== undefined) out.push({ word: 'table.leave', path: `${at}.leave` });
    if (isDoc(table['leave']) && table['leave']['absenceByTeam'] !== undefined) out.push({ word: 'table.leave.absenceByTeam', path: `${at}.leave.absenceByTeam` });
    if (table['removal'] !== undefined) out.push({ word: 'table.removal', path: `${at}.removal` });
    if (table['keep'] !== undefined) out.push({ word: 'table.keep', path: `${at}.keep` });
    if (table['expire'] !== undefined) out.push({ word: 'table.expire', path: `${at}.expire` });
    if (table['holders'] !== undefined) out.push({ word: 'table.holders', path: `${at}.holders` });
    if (isDoc(table['states']) && table['states']['actions'] !== undefined) out.push({ word: 'states.actions', path: `${at}.states.actions` });
    list(isDoc(table['states']) ? table['states']['actions'] : undefined).forEach((action, a) => {
      if (isDoc(action) && action['handOver'] !== undefined) out.push({ word: 'states.handOver', path: `${at}.states.actions.${String(a)}.handOver` });
      if (isDoc(action) && action['carries'] !== undefined) out.push({ word: 'states.carries', path: `${at}.states.actions.${String(a)}.carries` });
    });
    if (isDoc(table['states'])) {
      for (const [from, moves] of Object.entries(isDoc(table['states']['moves']) ? table['states']['moves'] : {})) {
        list(moves).forEach((move, m) => {
          if (isDoc(move) && move['planned'] === true) out.push({ word: 'states.planned', path: `${at}.states.moves.${from}.${String(m)}.planned` });
          if (isDoc(move) && isDoc(move['requires']) && move['requires']['notPast'] !== undefined) out.push({ word: 'states.notPast', path: `${at}.states.moves.${from}.${String(m)}.requires.notPast` });
          if (isDoc(move) && isDoc(move['requires']) && move['requires']['noPaymentInFlight'] !== undefined) out.push({ word: 'states.noPaymentInFlight', path: `${at}.states.moves.${from}.${String(m)}.requires.noPaymentInFlight` });
        });
      }
      for (const [child, rule] of Object.entries(isDoc(table['states']['children']) ? table['states']['children'] : {})) {
        if (isDoc(rule) && rule['moveOnCreate'] !== undefined) out.push({ word: 'states.moveOnCreate', path: `${at}.states.children.${child}.moveOnCreate` });
      }
      if (table['states']['supersedes'] !== undefined) out.push({ word: 'states.supersedes', path: `${at}.states.supersedes` });
      if (table['states']['starts'] !== undefined) out.push({ word: 'states.starts', path: `${at}.states.starts` });
      list(table['states']['timed']).forEach((rule, r) => {
        if (isDoc(rule) && rule['waitsForPayment'] !== undefined) out.push({ word: 'states.waitsForPayment', path: `${at}.states.timed.${String(r)}.waitsForPayment` });
      });
    }
    list(table['columns']).forEach((column, c) => {
      const rules = isDoc(column) && isDoc(column['rules']) ? column['rules'] : null;
      if (rules === null) return;
      const here = `${at}.columns.${String(c)}.rules`;
      if (rules['addOnLink'] !== undefined) out.push({ word: 'column.addOnLink', path: `${here}.addOnLink` });
      // A link filled from the settings row when nobody chooses one.
      if (rules['addOnLink'] !== undefined && rules['default'] !== undefined) out.push({ word: 'column.addOnLink.default', path: `${here}.default` });
      if (rules['tableRef'] !== undefined) out.push({ word: 'column.tableRef', path: `${here}.tableRef` });
      if (rules['legalVersion'] !== undefined) out.push({ word: 'column.legalVersion', path: `${here}.legalVersion` });
      if (rules['staff'] !== undefined) out.push({ word: 'column.staff', path: `${here}.staff` });
      if (rules['mentions'] !== undefined) out.push({ word: 'column.mentions', path: `${here}.mentions` });
      if (rules['place'] !== undefined) out.push({ word: 'column.place', path: `${here}.place` });
      if (rules['area'] !== undefined) out.push({ word: 'column.area', path: `${here}.area` });
      if (rules['linkable'] !== undefined) out.push({ word: 'column.linkable', path: `${here}.linkable` });
      if (isDoc(rules['linkable']) && rules['linkable']['same'] !== undefined) out.push({ word: 'linkable.same', path: `${here}.linkable.same` });
      if (rules['file'] !== undefined) out.push({ word: 'column.file', path: `${here}.file` });
      const file = isDoc(rules['file']) ? rules['file'] : null;
      if (file !== null && file['upload'] !== undefined) out.push({ word: 'file.upload', path: `${here}.file.upload` });
      if (file !== null && list(file['accept']).includes('tiff')) out.push({ word: 'file.tiff', path: `${here}.file.accept` });
      if (file !== null && typeof file['maxBytes'] === 'number' && file['maxBytes'] > FILE_COLUMN_EARLIER_MAX_BYTES) out.push({ word: 'file.large', path: `${here}.file.maxBytes` });
      if (isDoc(rules['file']) && list(rules['file']['accept']).some((kind) => typeof kind === 'string' && ASSET_KINDS.has(kind))) out.push({ word: 'file.assetKinds', path: `${here}.file.accept` });
      if (rules['changes'] !== undefined) out.push({ word: 'column.changes', path: `${here}.changes` });
      if (rules['history'] !== undefined) out.push({ word: 'column.history', path: `${here}.history` });
      for (const key of ['announce', 'plainText', 'customerKey', 'codeLast4'] as const) {
        if (rules[key] !== undefined) out.push({ word: `column.${key}`, path: `${here}.${key}` });
      }
      if (isDoc(rules['code']) && rules['code']['givenByLedger'] !== undefined) out.push({ word: 'code.givenByLedger', path: `${here}.code.givenByLedger` });
      if (isDoc(rules['lookup']) && rules['lookup']['held'] !== undefined) out.push({ word: 'lookup.held', path: `${here}.lookup.held` });
      if (isDoc(rules['rollup']) && rules['rollup']['capUnless'] !== undefined) out.push({ word: 'rollup.capUnless', path: `${here}.rollup.capUnless` });
      if (isDoc(rules['sequence']) && rules['sequence']['sample'] !== undefined) out.push({ word: 'sequence.sample', path: `${here}.sequence.sample` });
      if (isDoc(rules['rollup']) && rules['rollup']['latest'] !== undefined) out.push({ word: 'rollup.latest', path: `${here}.rollup.latest` });
      if (isDoc(rules['lookup']) && isDoc(rules['lookup']['table'])) out.push({ word: 'column.addOnLink', path: `${here}.lookup.table` });
      // A bound on a column that is no date, or a span of days: only dates were kept within dates before.
      const type = isDoc(column) ? column['type'] : undefined;
      for (const side of ['notBefore', 'notAfter'] as const) {
        const bound = rules[side];
        if (bound === 'now') out.push({ word: 'bounds.now', path: `${here}.${side}` });
        else if (bound !== undefined && ((type !== 'date' && type !== 'timestamptz') || (isDoc(bound) && bound['days'] !== undefined))) out.push({ word: 'bounds.other', path: `${here}.${side}` });
      }
      if (isDoc(rules['stamp']) && rules['stamp']['strict'] !== undefined) out.push({ word: 'stamp.strict', path: `${here}.stamp.strict` });
      if (isDoc(rules['stamp']) && rules['stamp']['notEarlier'] !== undefined) out.push({ word: 'stamp.notEarlier', path: `${here}.stamp.notEarlier` });
      if (rules['band'] !== undefined) out.push({ word: 'column.band', path: `${here}.band` });
      if (list(rules['changes']).some((guard) => isDoc(guard) && guard['notLoop'] !== undefined)) out.push({ word: 'changes.notLoop', path: `${here}.changes` });
      if (isDoc(rules['copy']) && rules['copy']['clearsWithLink'] !== undefined) out.push({ word: 'copy.clearsWithLink', path: `${here}.copy.clearsWithLink` });
      if (isDoc(rules['stamp']) && rules['stamp']['follows'] !== undefined) out.push({ word: 'stamp.follows', path: `${here}.stamp.follows` });
      if (isDoc(rules['stamp']) && isDoc(rules['stamp']['set']) && rules['stamp']['set']['addWorkingDays'] !== undefined) {
        out.push({ word: 'stamp.addWorkingDays', path: `${here}.stamp.set.addWorkingDays` });
      }
      if (rules['formula'] !== undefined && roundsUpOrDown(rules['formula'])) out.push({ word: 'formula.ceilFloor', path: `${here}.formula` });
      if (rules['stamp'] !== undefined && rules['requiredWhen'] !== undefined) out.push({ word: 'requiredWhen.stamp', path: `${here}.requiredWhen` });
    });
  });

  if (document['legal'] !== undefined) out.push({ word: 'legal', path: 'legal' });
  if (isDoc(document['legal']) && document['legal']['import'] !== undefined) out.push({ word: 'legal.import', path: 'legal.import' });
  if (document['staffAccounts'] !== undefined) out.push({ word: 'staffAccounts', path: 'staffAccounts' });
  if (document['personImport'] !== undefined) out.push({ word: 'personImport', path: 'personImport' });
  list(document['roles']).forEach((role, r) => {
    if (!isDoc(role)) return;
    if (role['invitedByApp'] !== undefined) out.push({ word: 'roles.invitedByApp', path: `roles.${String(r)}.invitedByApp` });
    if (role['followsFrom'] !== undefined) out.push({ word: 'roles.followsFrom', path: `roles.${String(r)}.followsFrom` });
    if (role['tables'] !== undefined) out.push({ word: 'roles.tables', path: `roles.${String(r)}.tables` });
    if (role['names'] !== undefined) out.push({ word: 'roles.names', path: `roles.${String(r)}.names` });
    // An update that reaches a row only while one of its columns holds some value.
    for (const [ref, limit] of Object.entries(isDoc(role['limits']) ? role['limits'] : {})) {
      if (isDoc(limit) && limit['writableFrom'] !== undefined) out.push({ word: 'roles.writableFrom', path: `roles.${String(r)}.limits.${ref}.writableFrom` });
      // A read, an update or a delete that reaches only some rows.
      if (isDoc(limit) && limit['rows'] !== undefined) out.push({ word: 'roles.rows', path: `roles.${String(r)}.limits.${ref}.rows` });
      for (const [action, reach] of Object.entries(isDoc(limit) && isDoc(limit['rows']) ? limit['rows'] : {})) {
        if (Array.isArray(reach)) out.push({ word: 'rows.several', path: `roles.${String(r)}.limits.${ref}.rows.${action}` });
        if ((Array.isArray(reach) ? reach : [reach]).some((one) => isDoc(one) && one['notBy'] !== undefined)) out.push({ word: 'rows.notBy', path: `roles.${String(r)}.limits.${ref}.rows.${action}` });
        if ((Array.isArray(reach) ? reach : [reach]).some((one) => isDoc(one) && one['via'] !== undefined)) out.push({ word: 'rows.via', path: `roles.${String(r)}.limits.${ref}.rows.${action}` });
        if ((Array.isArray(reach) ? reach : [reach]).some((one) => isDoc(one) && one['notThrough'] !== undefined)) out.push({ word: 'rows.notThrough', path: `roles.${String(r)}.limits.${ref}.rows.${action}` });
      }
    }
    if (list(role['tables']).length > 12) out.push({ word: 'roles.addOnActions', path: `roles.${String(r)}.tables` });
    list(role['tables']).forEach((grant, g) => {
      if (isDoc(grant) && (list(grant['actions']).includes('read_pii') || list(grant['actions']).includes('delete'))) out.push({ word: 'roles.addOnActions', path: `roles.${String(r)}.tables.${String(g)}.actions` });
      if (isDoc(grant) && isDoc(grant['limit']) && grant['limit']['writableFrom'] !== undefined) {
        out.push({ word: 'roles.writableFrom', path: `roles.${String(r)}.tables.${String(g)}.limit.writableFrom` });
      }
      if (isDoc(grant) && isDoc(grant['limit']) && grant['limit']['rows'] !== undefined) {
        out.push({ word: 'roles.rows', path: `roles.${String(r)}.tables.${String(g)}.limit.rows` });
        for (const [action, reach] of Object.entries(isDoc(grant['limit']['rows']) ? grant['limit']['rows'] : {})) {
          if (Array.isArray(reach)) out.push({ word: 'rows.several', path: `roles.${String(r)}.tables.${String(g)}.limit.rows.${action}` });
          if ((Array.isArray(reach) ? reach : [reach]).some((one) => isDoc(one) && one['notBy'] !== undefined)) out.push({ word: 'rows.notBy', path: `roles.${String(r)}.tables.${String(g)}.limit.rows.${action}` });
          if ((Array.isArray(reach) ? reach : [reach]).some((one) => isDoc(one) && one['via'] !== undefined)) out.push({ word: 'rows.via', path: `roles.${String(r)}.tables.${String(g)}.limit.rows.${action}` });
          if ((Array.isArray(reach) ? reach : [reach]).some((one) => isDoc(one) && one['notThrough'] !== undefined)) out.push({ word: 'rows.notThrough', path: `roles.${String(r)}.tables.${String(g)}.limit.rows.${action}` });
        }
      }
    });
  });
  // The fields a dashboard's tables are described with: on a column, on a link, on a table.
  if (document['provenance'] !== undefined) out.push({ word: 'app.provenance', path: 'provenance' });
  if (document['icon'] !== undefined) out.push({ word: 'app.icon', path: 'icon' });
  if (document['remix'] !== undefined) out.push({ word: 'app.remix', path: 'remix' });
  if (isDoc(document['apps']) && document['apps']['requires'] !== undefined) out.push({ word: 'apps.requires', path: 'apps.requires' });
  if (document['instance'] !== undefined) out.push({ word: 'instance', path: 'instance' });
  if (isDoc(document['instance'])) {
    list(document['instance']['systemEmails']).forEach((email, e) => {
      if (isDoc(email) && email['key'] === 'text-marketing-confirm') out.push({ word: 'instance.textMarketingConfirm', path: `instance.systemEmails.${String(e)}.key` });
    });
  }
  list(schema['tables']).forEach((table, t) => {
    if (!isDoc(table)) return;
    const at = `requiredSchema.tables.${String(t)}`;
    for (const key of ['exclude', 'existingCustomers', 'switchedOff', 'name', 'schema'] as const) {
      if (table[key] !== undefined) out.push({ word: `table.${key}`, path: `${at}.${key}` });
    }
    list(table['columns']).forEach((column, c) => {
      if (!isDoc(column)) return;
      const here = `${at}.columns.${String(c)}`;
      if (column['type'] === 'time') out.push({ word: 'column.time', path: `${here}.type` });
      if (typeof column['ref'] === 'string' && !/^[a-z][a-z0-9_]*$/.test(column['ref'])) out.push({ word: 'column.name', path: `${here}.ref` });
      for (const key of ['precision', 'hidden', 'yesNo'] as const) {
        if (column[key] !== undefined) out.push({ word: `column.${key}`, path: `${here}.${key}` });
      }
      const relation = isDoc(column['relation']) ? column['relation'] : {};
      if (relation['label'] !== undefined) out.push({ word: 'relation.label', path: `${here}.relation.label` });
      if (relation['remove'] !== undefined) out.push({ word: 'relation.remove', path: `${here}.relation.remove` });
      if (relation['constraint'] !== undefined) out.push({ word: 'relation.noConstraint', path: `${here}.relation.constraint` });
    });
  });
  for (const [name, optionList] of Object.entries(isDoc(document['optionLists']) ? document['optionLists'] : {})) {
    list(isDoc(optionList) ? optionList['values'] : undefined).forEach((value, v) => {
      if (isDoc(value) && value['description'] !== undefined) out.push({ word: 'optionList.description', path: `optionLists.${name}.values.${String(v)}.description` });
    });
  }
  list(document['emailTemplates']).forEach((template, t) => {
    if (isDoc(template) && template['calendar'] !== undefined) out.push({ word: 'emailTemplate.calendar', path: `emailTemplates.${String(t)}.calendar` });
    if (isDoc(template) && template['mustCarry'] !== undefined) out.push({ word: 'emailTemplates.mustCarry', path: `emailTemplates.${String(t)}.mustCarry` });
    for (const key of ['kind', 'category', 'brand', 'attachments'] as const) {
      if (isDoc(template) && template[key] !== undefined) out.push({ word: `email.${key}`, path: `emailTemplates.${String(t)}.${key}` });
    }
  });
  // A dashboard's second toolbar link, a ranking's named pair, a record page's tab words, a list's bulk action, a board's columns.
  list(document['pages']).forEach((page, p) => {
    if (isDoc(page) && page['envelope'] !== undefined) out.push({ word: 'page.envelope', path: `pages.${String(p)}.envelope` });
    if (isDoc(page) && page['views'] !== undefined) out.push({ word: 'page.views', path: `pages.${String(p)}.views` });
    const config = isDoc(page) && isDoc(page['config']) ? page['config'] : {};
    const here = `pages.${String(p)}.config`;
    // A page kept off the sidebar.
    if (isDoc(page) && isDoc(page['nav']) && page['nav']['offRail'] !== undefined) out.push({ word: 'nav.offRail', path: `pages.${String(p)}.nav.offRail` });
    const toolbar = isDoc(config['layout']) && isDoc(config['layout']['toolbar']) ? config['layout']['toolbar'] : {};
    if (toolbar['links'] !== undefined) out.push({ word: 'toolbar.links', path: `${here}.layout.toolbar.links` });
    if (config['tabs'] !== undefined) out.push({ word: 'config.tabs', path: `${here}.tabs` });
    if (config['bulk'] !== undefined) out.push({ word: 'config.bulk', path: `${here}.bulk` });
    if (config['columns'] !== undefined) out.push({ word: 'config.columns', path: `${here}.columns` });
    if (config['board'] !== undefined) out.push({ word: 'config.board', path: `${here}.board` });
    // A reference picker narrowed by another field of its form.
    const form = isDoc(config['form']) ? config['form'] : {};
    list(form['sections']).forEach((section, si) => {
      list(isDoc(section) ? section['fields'] : undefined).forEach((field, fi) => {
        if (isDoc(field) && isDoc(field['reference']) && field['reference']['scope'] !== undefined) {
          out.push({ word: 'form.referenceScope', path: `${here}.form.sections.${String(si)}.fields.${String(fi)}.reference.scope` });
        }
      });
    });
    const board = isDoc(config['board']) ? config['board'] : {};
    const boardCard = isDoc(board['card']) ? board['card'] : {};
    if (board['toolbar'] !== undefined) out.push({ word: 'board.toolbar', path: `${here}.board.toolbar` });
    if (boardCard['secondAmount'] !== undefined) out.push({ word: 'board.secondAmount', path: `${here}.board.card.secondAmount` });
    if (isDoc(boardCard['daysSince']) && (boardCard['daysSince']['label'] !== undefined || boardCard['daysSince']['labels'] !== undefined)) out.push({ word: 'board.daysLabel', path: `${here}.board.card.daysSince.label` });
    // A link to one screen of the app's staff side (`@staff/approvals`): on the toolbar, or a card's.
    const staffPath = (href: unknown): boolean => typeof href === 'string' && href.startsWith('@staff/');
    if (staffPath(isDoc(toolbar['link']) ? toolbar['link']['href'] : undefined)) out.push({ word: 'link.staffPath', path: `${here}.layout.toolbar.link.href` });
    list(toolbar['links']).forEach((link, l) => {
      if (isDoc(link) && staffPath(link['href'])) out.push({ word: 'link.staffPath', path: `${here}.layout.toolbar.links.${String(l)}.href` });
    });
    list(isDoc(config['layout']) ? config['layout']['items'] : undefined).forEach((item, i) => {
      if (!isDoc(item)) return;
      const at = `${here}.layout.items.${String(i)}`;
      if (item['module'] !== undefined) out.push({ word: 'card.module', path: `${at}.module` });
      const card = isDoc(item['config']) ? item['config'] : {};
      if (staffPath(card['href'])) out.push({ word: 'link.staffPath', path: `${at}.config.href` });
      list(card['columns']).forEach((column, c) => {
        if (isDoc(column) && column['labels'] !== undefined) out.push({ word: 'card.columnLabels', path: `${at}.config.columns.${String(c)}.labels` });
      });
    });
  });
  // An email block sent only with, or without, a variable; an add-on's links into its app; rows found by a table-and-row pair.
  const outbox = isDoc(document['outbox']) ? document['outbox'] : {};
  if (isDoc(outbox['columns']) && outbox['columns']['relayAcceptedAt'] !== undefined) out.push({ word: 'outbox.relayAcceptedAt', path: 'outbox.columns.relayAcceptedAt' });
  if (isDoc(outbox['pages']) && outbox['pages']['app'] !== undefined) out.push({ word: 'outbox.pages.app', path: 'outbox.pages.app' });
  if (outbox['classes'] !== undefined) out.push({ word: 'outbox.classes', path: 'outbox.classes' });
  if (outbox['purposes'] !== undefined) out.push({ word: 'outbox.purposes', path: 'outbox.purposes' });
  if (outbox['surveyLinks'] !== undefined) out.push({ word: 'outbox.surveyLinks', path: 'outbox.surveyLinks' });
  if (outbox['reviewLinks'] !== undefined) out.push({ word: 'outbox.reviewLinks', path: 'outbox.reviewLinks' });
  if (document['textTemplates'] !== undefined) out.push({ word: 'textTemplates', path: 'textTemplates' });
  if (document['textReplies'] !== undefined) out.push({ word: 'textReplies', path: 'textReplies' });
  if (outbox['channels'] !== undefined) out.push({ word: 'outbox.channels', path: 'outbox.channels' });
  if (outbox['waiting'] !== undefined) out.push({ word: 'outbox.waiting', path: 'outbox.waiting' });
  if (isDoc(outbox['settings']) && outbox['settings']['textName'] !== undefined) out.push({ word: 'outbox.settings.textName', path: 'outbox.settings.textName' });
  if (isDoc(outbox['recipient']) && outbox['recipient']['textPhone'] !== undefined) out.push({ word: 'outbox.recipient.textPhone', path: 'outbox.recipient.textPhone' });
  if (isDoc(outbox['columns']) && outbox['columns']['textReason'] !== undefined) out.push({ word: 'outbox.columns.textReason', path: 'outbox.columns.textReason' });
  if (isDoc(outbox['recipient']) && outbox['recipient']['phone'] !== undefined) out.push({ word: 'outbox.recipient.phone', path: 'outbox.recipient.phone' });
  if (isDoc(outbox['recipient']) && isDoc(outbox['recipient']['fallback']) && outbox['recipient']['fallback']['phone'] !== undefined) out.push({ word: 'outbox.recipient.phone', path: 'outbox.recipient.fallback.phone' });
  if (list(outbox['producers']).length > OUTBOX_PRODUCERS_BEFORE) out.push({ word: 'outbox.manyProducers', path: 'outbox.producers' });
  list(outbox['producers']).forEach((producer, p) => {
    if (isDoc(producer) && producer['payments'] !== undefined) out.push({ word: 'outbox.producerPayments', path: `outbox.producers.${String(p)}.payments` });
    if (isDoc(producer) && producer['dailyCap'] !== undefined) out.push({ word: 'outbox.dailyCap', path: `outbox.producers.${String(p)}.dailyCap` });
    if (isDoc(producer) && producer['replyTo'] !== undefined) out.push({ word: 'outbox.replyTo', path: `outbox.producers.${String(p)}.replyTo` });
    // A message about a row that was removed.
    if (isDoc(producer) && producer['onDelete'] !== undefined) out.push({ word: 'outbox.onDelete', path: `outbox.producers.${String(p)}.onDelete` });
  });
  list(document['emailTemplates']).forEach((template, t) => {
    for (const [locale, content] of Object.entries(isDoc(template) && isDoc(template['locales']) ? template['locales'] : {})) {
      list(isDoc(content) ? content['blocks'] : undefined).forEach((block, b) => {
        const data = isDoc(block) && isDoc(block['data']) ? block['data'] : {};
        const here = `emailTemplates.${String(t)}.locales.${locale}.blocks.${String(b)}.data`;
        if (isDoc(block) && block['showWhen'] !== undefined) out.push({ word: 'email.showWhen', path: `emailTemplates.${String(t)}.locales.${locale}.blocks.${String(b)}.showWhen` });
        for (const mark of ['onlyWith', 'onlyWithout'] as const) if (data[mark] !== undefined) out.push({ word: `email.${mark}`, path: `${here}.${mark}` });
        if (isDoc(data['from']) && data['from']['addOn'] !== undefined) out.push({ word: 'rows.pair', path: `${here}.from` });
        if (isDoc(block) && block['block'] === 'email.image' && typeof data['fileId'] === 'string' && data['fileId'].includes('{{')) out.push({ word: 'email.rowPicture', path: `${here}.fileId` });
      });
    }
  });
  // A placeholder that says its own backup (`{{name|words}}`): in a template, or in a rule's own texts.
  for (const part of ['emailTemplates', 'automations'] as const) {
    list(document[part]).forEach((entry, e) => {
      if (placeholdersIn(JSON.stringify(entry ?? null)).some((placeholder) => placeholder.backup !== undefined)) out.push({ word: 'placeholder.backup', path: `${part}.${String(e)}` });
    });
  }
  // The staff columns of the manifest's tables, by name, and the templates each rule's e-mails send.
  const staffRefs = new Set(
    list(isDoc(document['requiredSchema']) ? document['requiredSchema']['tables'] : undefined).flatMap((table) =>
      list(isDoc(table) ? table['columns'] : undefined).flatMap((column) => (isDoc(column) && isDoc(column['rules']) && column['rules']['staff'] === true && typeof column['ref'] === 'string' ? [column['ref']] : [])),
    ),
  );
  const ruleTemplates = (rule: unknown): string[] => {
    const out: string[] = [];
    const walk = (nodes: unknown): void => {
      for (const node of list(nodes)) {
        if (!isDoc(node)) continue;
        if (isDoc(node['action']) && node['action']['kind'] === 'email' && typeof node['action']['templateKey'] === 'string') out.push(node['action']['templateKey']);
        for (const branch of list(node['branches'])) walk(isDoc(branch) ? branch['nodes'] : undefined);
      }
    };
    walk(isDoc(rule) && isDoc(rule['graph']) ? rule['graph']['nodes'] : undefined);
    return out;
  };
  /** Whether a rule holds an amount of time read from a setting, anywhere in it. */
  const holdsSettingAmount = (value: unknown): boolean =>
    Array.isArray(value) ? value.some(holdsSettingAmount) : isDoc(value) && ((value['amount'] !== undefined && value['unit'] !== undefined && value['setting'] !== undefined) || Object.values(value).some(holdsSettingAmount));
  // More rules than a manifest could ship before.
  if (list(document['automations']).length > 12) out.push({ word: 'automations.many', path: 'automations' });
  if (list(document['automations']).length > 24) out.push({ word: 'automations.more', path: 'automations' });
  // A rule that uses a step an add-on gives.
  list(document['automations']).forEach((rule, r) => {
    const steps = (nodes: unknown, at: string): void => {
      list(nodes).forEach((node, n) => {
        if (!isDoc(node)) return;
        if (isDoc(node['action']) && node['action']['kind'] === 'add-on.step') out.push({ word: 'automations.addOnStep', path: `${at}.${String(n)}.action` });
        const action = isDoc(node['action']) ? node['action'] : {};
        const to = isDoc(action['to']) ? action['to'] : {};
        if ((action['kind'] === 'notification' && to['column'] !== undefined) || (action['kind'] === 'email' && to['kind'] === 'staff')) out.push({ word: 'automations.staffRecipient', path: `${at}.${String(n)}.action.to` });
        if (action['kind'] === 'email' && action['replyTo'] !== undefined) out.push({ word: 'automations.replyTo', path: `${at}.${String(n)}.action.replyTo` });
        if (action['kind'] === 'email' && action['class'] !== undefined) out.push({ word: 'automations.emailClass', path: `${at}.${String(n)}.action.class` });
        if (action['kind'] === 'notification' && (to['lead'] !== undefined || to['else'] !== undefined)) out.push({ word: 'automations.lead', path: `${at}.${String(n)}.action.to` });
        if (action['kind'] === 'notification' && to['lead'] === true && to['else'] === undefined) out.push({ word: 'automations.leadAlone', path: `${at}.${String(n)}.action.to` });
        if ((action['kind'] === 'notification' && to['listed'] !== undefined) || (action['kind'] === 'email' && to['kind'] === 'listed')) out.push({ word: 'automations.listed', path: `${at}.${String(n)}.action.to` });
        if (action['urgent'] !== undefined) out.push({ word: 'automations.urgent', path: `${at}.${String(n)}.action.urgent` });
        if (action['kind'] === 'digest') out.push({ word: 'automations.digest', path: `${at}.${String(n)}.action` });
        if (action['kind'] === 'digest') {
          list(action['sections']).forEach((section, s) => {
            for (const key of ['reach', 'sum', 'by', 'target', 'within'] as const) {
              if (isDoc(section) && section[key] !== undefined) out.push({ word: `digest.${key}`, path: `${at}.${String(n)}.action.sections.${String(s)}.${key}` });
            }
          });
        }
        if (action['kind'] === 'record.create' && action['name'] !== undefined) out.push({ word: 'automations.stepName', path: `${at}.${String(n)}.action.name` });
        if (action['kind'] === 'webhook') out.push({ word: 'automations.webhook', path: `${at}.${String(n)}.action` });
        if (action['kind'] === 'document.render') out.push({ word: 'automations.documentRender', path: `${at}.${String(n)}.action` });
        if (action['kind'] === 'text') out.push({ word: 'automations.text', path: `${at}.${String(n)}.action` });
        if (action['kind'] === 'email' && to['kind'] === 'fixed') out.push({ word: 'automations.fixedAddress', path: `${at}.${String(n)}.action.to` });
        if (action['kind'] === 'email' && action['purpose'] !== undefined) out.push({ word: 'automations.purpose', path: `${at}.${String(n)}.action.purpose` });
        // A value read from the settings row, a day so many days on.
        for (const [ref, value] of Object.entries(isDoc(action['values']) ? action['values'] : {})) {
          if (isDoc(value) && value['setting'] !== undefined) out.push({ word: 'automations.settingValue', path: `${at}.${String(n)}.action.values.${ref}` });
          if (isDoc(value) && value['setting'] !== undefined && value['else'] !== undefined) out.push({ word: 'automations.settingElse', path: `${at}.${String(n)}.action.values.${ref}` });
          if (isDoc(value) && value['daysAfter'] !== undefined) out.push({ word: 'automations.daysAfter', path: `${at}.${String(n)}.action.values.${ref}` });
        }
        // A condition or branch step that asks an add-on's words.
        if (isDoc(node['condition']) && isDoc(node['condition']['left']) && node['condition']['left']['words'] !== undefined) out.push({ word: 'automations.words', path: `${at}.${String(n)}.condition.left.words` });
        list(node['branches']).forEach((branch, b) => steps(isDoc(branch) ? branch['nodes'] : undefined, `${at}.${String(n)}.branches.${String(b)}.nodes`));
      });
    };
    steps(isDoc(rule) && isDoc(rule['graph']) ? rule['graph']['nodes'] : undefined, `automations.${String(r)}.graph.nodes`);
    // What a rule reads in its own texts and in the templates its e-mails send: a person's name by a staff column, the record's address.
    const read = [JSON.stringify(rule ?? null), ...ruleTemplates(rule).map((key) => JSON.stringify(list(document['emailTemplates']).find((template) => isDoc(template) && template['key'] === key) ?? null))];
    const names = read.flatMap((text) => placeholdersIn(text).map((placeholder) => placeholder.name));
    if (names.some((name) => name.endsWith('.name') && staffRefs.has(name.split('.').at(-2) ?? ''))) out.push({ word: 'automations.staffName', path: `automations.${String(r)}` });
    if (names.includes('recordUrl')) out.push({ word: 'automations.recordUrl', path: `automations.${String(r)}` });
    if (names.some((name) => name.startsWith('was.'))) out.push({ word: 'automations.was', path: `automations.${String(r)}` });
    if (holdsSettingAmount(rule)) out.push({ word: 'automations.settingAmount', path: `automations.${String(r)}` });
    const forEach = isDoc(rule) && isDoc(rule['trigger']) && isDoc(rule['trigger']['forEach']) ? rule['trigger']['forEach'] : {};
    if (forEach['once'] === 'per-spell') out.push({ word: 'automations.perSpell', path: `automations.${String(r)}.trigger.forEach.once` });
    if (isDoc(rule) && isDoc(rule['trigger']) && rule['trigger']['watch'] !== undefined) out.push({ word: 'automations.watch', path: `automations.${String(r)}.trigger.watch` });
  });
  // An app's e-mail that names the person a staff column names: a template the outbox sends reading `<…>.<staff column>.name`.
  const outboxTemplates = new Set(Object.values(isDoc(outbox['kinds']) ? outbox['kinds'] : {}).filter((key): key is string => typeof key === 'string'));
  list(document['emailTemplates']).forEach((template, t) => {
    if (!isDoc(template) || typeof template['key'] !== 'string' || !outboxTemplates.has(template['key'])) return;
    const names = placeholdersIn(JSON.stringify(template)).map((placeholder) => placeholder.name);
    if (names.some((name) => name.endsWith('.name') && name.split('.').length >= 3 && staffRefs.has(name.split('.').at(-2) ?? ''))) out.push({ word: 'outbox.staffName', path: `emailTemplates.${String(t)}` });
  });
  list(document['documents']).forEach((entry, d) => {
    for (const key of ['options', 'trigger', 'deliver'] as const) {
      if (isDoc(entry) && entry[key] !== undefined) out.push({ word: `documents.${key}`, path: `documents.${String(d)}.${key}` });
    }
    for (const [slot, source] of Object.entries(isDoc(entry) && isDoc(entry['mapping']) ? entry['mapping'] : {})) {
      const sources = isDoc(source) ? [...(isDoc(source['collection']) ? [source['collection']] : []), ...list(source['collections'])] : [];
      if (sources.some((one) => isDoc(one) && one['addOn'] !== undefined)) out.push({ word: 'rows.pair', path: `documents.${String(d)}.mapping.${slot}` });
    }
  });

  list(document['publicAccess']).forEach((entry, e) => {
    if (isDoc(entry) && isDoc(entry['unlockBy']) && entry['unlockBy']['self'] === true) {
      out.push({ word: 'unlockBy.self', path: `publicAccess.${String(e)}.unlockBy` });
    }
    if (isDoc(entry) && entry['words'] !== undefined) out.push({ word: 'availability.words', path: `publicAccess.${String(e)}.words` });
    if (isDoc(entry) && entry['requiresWhen'] !== undefined) out.push({ word: 'publicAccess.requiresWhen', path: `publicAccess.${String(e)}.requiresWhen` });
    if (isDoc(entry) && entry['consent'] !== undefined) out.push({ word: 'publicAccess.consent', path: `publicAccess.${String(e)}.consent` });
    if (isDoc(entry) && entry['key'] === 'forms') out.push({ word: 'publicAccess.forms', path: `publicAccess.${String(e)}.key` });
    if (isDoc(entry) && entry['key'] === 'chat') out.push({ word: 'publicAccess.chat', path: `publicAccess.${String(e)}.key` });
    if (isDoc(entry) && entry['key'] === 'site') out.push({ word: 'publicAccess.site', path: `publicAccess.${String(e)}.key` });
    if (isDoc(entry) && entry['counted'] !== undefined) out.push({ word: 'publicAccess.counted', path: `publicAccess.${String(e)}.counted` });
    if (isDoc(entry) && entry['source'] !== undefined) out.push({ word: 'publicAccess.forms.source', path: `publicAccess.${String(e)}.source` });
    if (isDoc(entry) && entry['appColumn'] !== undefined) out.push({ word: 'publicAccess.appColumn', path: `publicAccess.${String(e)}.appColumn` });
    if (isDoc(entry) && entry['heldBy'] !== undefined) out.push({ word: 'publicAccess.heldBy', path: `publicAccess.${String(e)}.heldBy` });
    if (isDoc(entry) && isDoc(entry['forget']) && entry['forget']['copies'] !== undefined) out.push({ word: 'publicAccess.forget.copies', path: `publicAccess.${String(e)}.forget.copies` });
    // A guest's uploads, on the entry or on any level of its child rows.
    const uploadsIn = (node: unknown, path: string): void => {
      if (!isDoc(node)) return;
      if (node['uploads'] !== undefined) out.push({ word: 'publicAccess.uploads', path: `${path}.uploads` });
      for (const [name, child] of Object.entries(isDoc(node['children']) ? node['children'] : {})) uploadsIn(child, `${path}.children.${name}`);
    };
    uploadsIn(entry, `publicAccess.${String(e)}`);
    if (isDoc(entry) && entry['assets'] !== undefined) out.push({ word: 'publicAccess.assets', path: `publicAccess.${String(e)}.assets` });
    // The wider methods and the endpoint's own address, pages, rate and reply.
    if (isDoc(entry) && Array.isArray(entry['methods'])) {
      if (entry['methods'].includes('PUT')) out.push({ word: 'publicAccess.put', path: `publicAccess.${String(e)}.methods` });
      if (entry['methods'].includes('BATCH')) out.push({ word: 'publicAccess.batch', path: `publicAccess.${String(e)}.methods` });
    }
    for (const [key, word] of [['path', 'publicAccess.path'], ['pagination', 'publicAccess.pagination'], ['rateLimit', 'publicAccess.rateLimit'], ['response', 'publicAccess.response']] as const) {
      if (isDoc(entry) && entry[key] !== undefined) out.push({ word, path: `publicAccess.${String(e)}.${key}` });
    }
    // A shopper's lists, and pages said by a file not made on an Adminium.
    for (const key of ['filterable', 'searchable', 'orderable', 'via', 'count'] as const) {
      if (isDoc(entry) && entry[key] !== undefined) out.push({ word: `publicAccess.${key}`, path: `publicAccess.${String(e)}.${key}` });
    }
    const publisher = isDoc(document['publisher']) ? document['publisher']['id'] : undefined;
    if (isDoc(entry) && entry['pagination'] !== undefined && publisher !== 'local') {
      out.push({ word: 'publicAccess.appPagination', path: `publicAccess.${String(e)}.pagination` });
    }
  });
  return out;
}
