/**
 * WHAT THE ADMINIUM THIS PAGE RUNS ON SAYS OF ITS WORDS (from Adminium 0.3.99).
 *
 * People who run a server can change this app's words there, add a language
 * of their own and switch one off. The side's config (`surface-config.json`,
 * read at boot by `staffConnection.ts` or `publicConfig.ts`) then names:
 *
 *   - `translations: { v, base }`: where the changed words are read,
 *     `<base><part>/<tag>.json?v=<v>`, a map of this app's keys to what was
 *     written. Named only once somebody changed a word.
 *   - `languages`: the languages the server offers, in its order, each with its
 *     tag, its name in itself, its direction and its plural categories. Named
 *     only when the list is not the shipped eight.
 *
 * Neither is named by an older server, in the demo or with a baked key: the
 * app's own words and languages then stand, as before.
 *
 * A staff side is served the `staff` and `shared` parts, a customer side
 * `customer` and `shared`; both read `legal`, the legal kit's words written on
 * the server in a language the kit does not ship (by the kit's ids, for
 * `kitWordsIn`). Each part in each language is asked once per page; a failed
 * ask is no change. The side is named by the module that read the config (the
 * studio's desk or the clients' pages), so this file reads no build-time
 * switch and loads outside Vite too. Module state, like the rest of the boot-time facts
 * (`ambient.ts`): it arrives before React mounts.
 */
/** One language the server offers. */
export interface ServedLanguage {
  /** BCP 47 (`sw-KE`). */
  tag: string;
  /** Its name in itself (`Kiswahili`). */
  name: string;
  dir: "ltr" | "rtl";
  /** Its plural categories, in CLDR's order. */
  plurals: string[];
}

/** The words people changed for one language, as the page reads them. */
export interface ChangedWords {
  /** This app's keys → what was written (the side's parts together). */
  screens: Readonly<Record<string, string>>;
  /** The legal kit's word ids → what was written: for `kitWordsIn`. */
  legal: Readonly<Record<string, string>>;
}

export const NO_CHANGES: ChangedWords = { screens: {}, legal: {} };

type Part = "staff" | "customer" | "shared" | "legal";
export type Side = "staff" | "customer";

let folder: { base: string; v: number | null } | null = null;
let servedSide: Side | null = null;
let languages: ServedLanguage[] | null = null;
const asked = new Map<string, Promise<Record<string, string>>>();
const held = new Map<string, ChangedWords>();

const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

const text = (value: unknown): string | null => (typeof value === "string" && value.trim() !== "" ? value.trim() : null);

/** Only the string values of a map: anything else is not a word. */
function words(value: unknown): Record<string, string> {
  return Object.fromEntries(Object.entries(record(value)).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
}

/** A tag as the page writes it (`sw_KE` → `sw-KE`), or null. */
function canonical(value: unknown): string | null {
  const raw = text(value);
  if (raw === null) return null;
  try {
    return Intl.getCanonicalLocales(raw.replaceAll("_", "-"))[0] ?? null;
  } catch {
    return null;
  }
}

function languagesOf(value: unknown): ServedLanguage[] | null {
  if (!Array.isArray(value)) return null;
  const out: ServedLanguage[] = [];
  for (const one of value) {
    const entry = record(one);
    const tag = canonical(entry.tag);
    if (tag === null || out.some((known) => known.tag === tag)) continue;
    const plurals = Array.isArray(entry.plurals) ? entry.plurals.filter((p): p is string => typeof p === "string") : [];
    out.push({ tag, name: text(entry.name) ?? tag, dir: entry.dir === "rtl" ? "rtl" : "ltr", plurals: plurals.length > 0 ? plurals : ["other"] });
  }
  return out;
}

/** Reads `translations` and `languages` from a side's config document. Called once at boot; nothing named, nothing read. */
export function setServedWords(doc: unknown, side: Side | null = null): void {
  servedSide = side;
  const d = record(doc);
  const named = record(d.translations);
  const base = text(named.base);
  folder = base === null ? null : { base: base.endsWith("/") ? base : `${base}/`, v: typeof named.v === "number" ? named.v : null };
  languages = languagesOf(d.languages);
  asked.clear();
  held.clear();
}

/** The languages the server offers, in its order; null when it names none (offer the app's own). */
export const servedLanguages = (): readonly ServedLanguage[] | null => languages;

/** The parts this side is served. */
export function partsOfSide(side: string | null): Part[] {
  if (side === "staff") return ["staff", "shared"];
  if (side === "customer") return ["customer", "shared"];
  return [];
}

function part(name: Part, tag: string, doFetch: typeof fetch): Promise<Record<string, string>> {
  if (folder === null) return Promise.resolve({});
  const at = `${name}/${tag}`;
  let found = asked.get(at);
  if (found === undefined) {
    const url = `${folder.base}${encodeURIComponent(name)}/${encodeURIComponent(tag)}.json${folder.v === null ? "" : `?v=${String(folder.v)}`}`;
    found = (async () => {
      try {
        const res = await doFetch(url, { credentials: "same-origin" });
        return res.ok ? words(await res.json()) : {};
      } catch {
        // An older server answers with its page, or the network failed: the app's own words stand.
        return {};
      }
    })();
    asked.set(at, found);
  }
  return found;
}

/** The words people changed in one language, for this side; none when the server names no folder. */
export async function changedWords(tag: string, opts: { side?: Side | null; fetchImpl?: typeof fetch } = {}): Promise<ChangedWords> {
  const known = held.get(tag);
  if (known !== undefined) return known;
  if (folder === null) return NO_CHANGES;
  const doFetch = opts.fetchImpl ?? fetch;
  const [screens, legal] = await Promise.all([
    Promise.all(partsOfSide(opts.side ?? servedSide).map((name) => part(name, tag, doFetch))).then((maps) => Object.assign({}, ...maps) as Record<string, string>),
    part("legal", tag, doFetch),
  ]);
  const out: ChangedWords = { screens, legal };
  held.set(tag, out);
  return out;
}

/** The changed words of a language already read, or null: what the first frame can show without waiting. */
export const changedNow = (tag: string): ChangedWords | null => (folder === null ? NO_CHANGES : (held.get(tag) ?? null));
