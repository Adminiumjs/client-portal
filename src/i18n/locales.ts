/**
 * Locale registry — a deliberate mirror of Adminium's canonical registry
 * (`@adminium/i18n`'s `locales.ts`). This app is a standalone repo published to
 * the Adminiumjs org and cannot depend on the monorepo, so the table is copied
 * rather than imported. It carries the same invariant: `dir` is DERIVED from
 * the locale and is never independently settable, so adding an RTL language
 * later is a data change here and nothing else.
 *
 * These are the eight languages the app ships words in. The Adminium it runs on
 * may offer others (a language its people made, from 0.3.99): its config names
 * them (`served.ts`), and then the app offers those, in the server's order,
 * with the server's name and direction for each; a language it ships no words
 * in reads English under the words people wrote there.
 */
import { servedLanguages } from "./served.ts";

export interface Locale {
  /** BCP-47 tag — used for the `lang` attribute and every `Intl.*` call. */
  tag: string;
  /** Endonym. A locale picker always lists languages in their own language. */
  native: string;
  dir: "ltr" | "rtl";
}

export const LOCALES = {
  "en-US": { tag: "en-US", native: "English (US)", dir: "ltr" },
  "de-DE": { tag: "de-DE", native: "Deutsch", dir: "ltr" },
  "fr-FR": { tag: "fr-FR", native: "Français", dir: "ltr" },
  "cs-CZ": { tag: "cs-CZ", native: "Čeština", dir: "ltr" },
  "da-DK": { tag: "da-DK", native: "Dansk", dir: "ltr" },
  "zh-CN": { tag: "zh-CN", native: "简体中文", dir: "ltr" },
  "zh-TW": { tag: "zh-TW", native: "繁體中文", dir: "ltr" },
  "ar-EG": { tag: "ar-EG", native: "العربية (مصر)", dir: "rtl" },
} as const satisfies Record<string, Locale>;

/** One of the eight languages the app ships words in. */
export type ShippedTag = keyof typeof LOCALES;

/**
 * A language the page may be in: one the app ships, or one the server offers.
 * A BCP-47 tag (`de-DE`, `sw-KE`), never a store id (`de_DE`).
 */
export type LocaleTag = string;

export const LOCALE_TAGS = Object.keys(LOCALES) as ShippedTag[];
export const DEFAULT_LOCALE: ShippedTag = "en-US";

export function isShippedTag(v: unknown): v is ShippedTag {
  return typeof v === "string" && v in LOCALES;
}

/** A tag as the page writes it (`de_DE` → `de-DE`), or null for something no `Intl` call takes. */
export function asTag(v: unknown): LocaleTag | null {
  if (typeof v !== "string" || v.trim() === "") return null;
  try {
    return Intl.getCanonicalLocales(v.trim().replaceAll("_", "-"))[0] ?? null;
  } catch {
    return null;
  }
}

/** The languages the page offers, in order: the server's when it names them, else the eight the app ships. */
export function offeredTags(): LocaleTag[] {
  const served = servedLanguages();
  return served === null || served.length === 0 ? [...LOCALE_TAGS] : served.map((language) => language.tag);
}

/** Whether the page offers a language (a tag as `asTag` writes it). */
export function isLocaleTag(v: unknown): v is LocaleTag {
  return typeof v === "string" && offeredTags().includes(v);
}

/** A language's name in itself: the server's for a language it names, the app's own, else what `Intl` calls it. */
export function nativeName(tag: LocaleTag): string {
  const served = servedLanguages()?.find((language) => language.tag === tag);
  if (served !== undefined) return served.name;
  if (isShippedTag(tag)) return LOCALES[tag].native;
  try {
    return new Intl.DisplayNames([tag], { type: "language" }).of(tag) ?? tag;
  } catch {
    return tag;
  }
}

export function dirFor(tag: LocaleTag): "ltr" | "rtl" {
  const served = servedLanguages()?.find((language) => language.tag === tag);
  if (served !== undefined) return served.dir;
  return isShippedTag(tag) ? LOCALES[tag].dir : "ltr";
}

/**
 * Best-effort match of a browser language to an offered locale: exact tag
 * first, then language-only (`de-AT` → `de-DE`), else English. `zh` is
 * disambiguated by script/region because Simplified and Traditional are
 * separately translated and must not fall through to each other.
 */
export function resolveLocale(preferred: readonly string[], offered: readonly LocaleTag[] = offeredTags()): LocaleTag {
  for (const raw of preferred) {
    const tag = asTag(raw);
    if (tag !== null && offered.includes(tag)) return tag;
    const lower = raw.toLowerCase();
    if (lower.startsWith("zh")) {
      const pick = /hant|tw|hk|mo/.test(lower) ? "zh-TW" : "zh-CN";
      if (offered.includes(pick)) return pick;
      continue;
    }
    const lang = lower.split(/[-_]/)[0];
    const hit = offered.find((t) => t.toLowerCase().split("-")[0] === lang);
    if (hit) return hit;
  }
  return offered.includes(DEFAULT_LOCALE) ? DEFAULT_LOCALE : (offered[0] ?? DEFAULT_LOCALE);
}
