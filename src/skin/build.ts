/**
 * The slots' props, built from what the clients' side already reads: the
 * studio's public settings (its name, mark, reply-to address, phone). Nothing
 * here reads a row a slot is not given.
 */
import { useI18n } from "../i18n/index.tsx";
import { yearOf } from "../lib/dates.ts";
import { today } from "../lib/clock.ts";
import { usePortal } from "../state/portal.ts";
import type { Brand, SlotInput, Target } from "./props.ts";

/** The studio's mark as a picture: an `https:` or `data:image/` address its settings hold, else none. */
const pictureOf = (mark: string | null | undefined) => (typeof mark === "string" && /^(https?:|data:image\/)/.test(mark) ? { url: mark, alt: "" } : null);

export function useBrand(): Brand {
  const studio = usePortal((s) => s.studio?.settings ?? null);
  const name = studio?.name ?? "";
  return { name, mark: Array.from(name.trim())[0]?.toUpperCase() ?? "", logo: pictureOf(studio?.mark), tagline: studio?.tagline || null };
}

export function useFooter(): SlotInput<"footer"> {
  const { t, number } = useI18n();
  const brand = useBrand();
  const studio = usePortal((s) => s.studio?.settings ?? null);
  const contact: Target[] = [];
  if (studio?.reply_to != null && studio.reply_to !== "") contact.push({ to: `mailto:${studio.reply_to}`, label: studio.reply_to });
  if (studio?.phone != null && studio.phone !== "") contact.push({ to: `tel:${studio.phone.replace(/[^\d+]/g, "")}`, label: studio.phone });
  const year = number(yearOf(today()), { useGrouping: false });
  return { brand, line: t("frame.copyright", { year, studio: brand.name }), lines: [], contact, legal: [] };
}

/** The owner's one line above the header: none until the studio's theme layer gives it one. */
export function useAnnouncement(): SlotInput<"announcement"> | null {
  return null;
}
