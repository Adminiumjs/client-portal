// SPDX-License-Identifier: AGPL-3.0-only
/**
 * THIS APP'S WORDS: WHERE THEY WERE, AND WHICH PART EACH GOES TO.
 *
 * `convert.mjs` reads this. The other scripts here are the same in every app;
 * an app that copies them writes its own of this file.
 */

export default {
  /** `|` plural forms, one per plural category of the language. */
  plural: 'pipe',

  /**
   * The plural categories the app's own runtime wrote each language's `|` forms in before the folder (its
   * `PLURAL_ORDER`): a word moves with every category given the form that runtime showed (`pipe.mjs`).
   */
  pluralOrder: {
    'en-US': ['one', 'other'],
    'de-DE': ['one', 'other'],
    'fr-FR': ['one', 'other'],
    'da-DK': ['one', 'other'],
    'cs-CZ': ['one', 'few', 'other'],
    'zh-CN': ['other'],
    'zh-TW': ['other'],
    'ar-EG': ['zero', 'one', 'two', 'few', 'many', 'other'],
  },

  /** The screens' words before the folder: area modules, every language in one (layout `areas`), in the registry's order. */
  screens: {
    layout: 'areas',
    dir: 'src/i18n/strings',
    areas: [
      'chrome', 'home', 'enquiries', 'proposals', 'composer', 'projects', 'review', 'handover', 'clients', 'invoices',
      'chasing', 'terms', 'settings', 'sheets', 'client', 'time', 'expenses', 'suppliers', 'scoping', 'schedule',
      'capacity', 'money', 'archive', 'emails', 'enquire',
    ],
  },

  /** The manifest's labels before the folder: a module keyed by the English label (layout `english-keyed`). */
  manifest: { layout: 'english-keyed', modules: [{ file: 'src/manifest/words.ts', name: 'WORDS' }] },

  /**
   * Which part each area's words go to, instead of by where each key is named (`parts.mjs`). The clients' build
   * carries the chrome and the clients' own areas and nothing of the desk's (a test of the built bundles holds it to
   * that), so the parts follow those areas: the chrome, which both sides draw, is `shared`; the clients' pages and
   * the enquiry form are `customer`; every other area is the desk's, `staff`. Once the old modules are gone each key
   * stays in the part the folder has it in.
   */
  areaParts: { areas: { chrome: 'shared', client: 'customer', enquire: 'customer' }, other: 'staff' },

  /** No review ledger: the app kept none before the folder, so there is no `translations/status/` to write. */
  status: undefined,

  /**
   * Keys nobody may change on a server in the languages the app ships: the sentence a client ticks to accept and
   * sign a proposal. The signature, the time and the fingerprint of the proposal and its terms are kept with that
   * tick, so the words beside the box must be the words shipped. A first run writes these into `index.json`; after
   * that the folder's own list stands.
   */
  locked: ['client.proposal.agree', 'client.proposal.agreeNoTerms'],

  /** Keys read on signed-out screens, or announced: none of this app's own. */
  sensitive: [],
  accessibleNames: [],
};
