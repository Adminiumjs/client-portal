// SPDX-License-Identifier: AGPL-3.0-only
/**
 * `|` PLURAL FORMS, WRITTEN AS ADMINIUM READS THEM.
 *
 * In the folder a `pipe` word has one form per plural category of its
 * language, in CLDR's order (zero, one, two, few, many, other), the categories
 * being the language's own as `Intl.PluralRules` names them: French writes
 * three (one, many, other), Czech four (one, few, many, other), Chinese one.
 *
 * An app's own runtime used to keep a shorter table of its own (French one and
 * other, Czech one, few and other), took the last form for a category its
 * table did not list, and the only form when a word had one. So a word moves
 * to the folder with each of its language's categories given the form the old
 * runtime showed for it: every number reads as it did, and the word has the
 * forms Adminium checks for.
 */

/** CLDR's plural categories, in the order `pipe` forms are written. */
export const PLURAL_ORDER = ['zero', 'one', 'two', 'few', 'many', 'other'];

/** The plural categories a language writes, in order (`Intl.PluralRules`); `other` alone for a tag it cannot read. */
export function pipeForms(tag) {
  let categories;
  try {
    categories = new Intl.PluralRules(tag).resolvedOptions().pluralCategories;
  } catch {
    categories = ['other'];
  }
  return PLURAL_ORDER.filter((category) => categories.includes(category));
}

/**
 * A word as the folder writes it, from the word as an app's runtime read it
 * with `order` (that language's categories in its old table). A word whose
 * English has no forms is returned as it is.
 */
export function inLanguageForms(text, english, tag, order) {
  if (!english.includes('|')) return text;
  const forms = text.split('|');
  const shown = (category) => {
    const at = order.indexOf(category);
    return forms[at === -1 ? forms.length - 1 : Math.min(at, forms.length - 1)];
  };
  return pipeForms(tag).map(shown).join('|');
}

/** Every word of `{ tag: { key: text } }` in its language's forms (see `inLanguageForms`); `orders` is the old table by tag. */
export function inLanguagesForms(words, english, orders) {
  const out = {};
  for (const [tag, own] of Object.entries(words)) {
    const order = orders[tag] ?? pipeForms(tag);
    out[tag] = Object.fromEntries(Object.entries(own).map(([key, text]) => [key, english[key] === undefined ? text : inLanguageForms(text, english[key], tag, order)]));
  }
  return out;
}
