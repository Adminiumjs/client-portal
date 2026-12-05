/**
 * The page's own controls a look may place in its frame (a host): the
 * signed-in client's sign-out (named by their company), light or dark, and
 * the page's language. A look places them; it never draws its own, so their
 * names, their states and their keyboard paths stay the page's.
 */
import { HOST_OFF } from "@adminiumjs/skin-kit/react";
import { Check, Languages, LogOut, Moon, Sun } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import { LOCALES, LOCALE_TAGS, useI18n } from "../i18n/index.tsx";
import { signOut } from "../state/clientActions.ts";
import { usePortal } from "../state/portal.ts";
import { endPreview, toggleTheme, useUi } from "../state/ui.ts";
import type { HostId } from "./props.ts";

function LanguageMenu() {
  const { t, locale, setLocale } = useI18n();
  const [openMenu, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const menuId = useId();
  useEffect(() => {
    if (!openMenu) return;
    box.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
    const onDown = (event: MouseEvent) => {
      if (box.current !== null && !box.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [openMenu]);
  return (
    <div className="lang" ref={box}>
      <button type="button" className="icon-btn ol-gi" aria-label={t("portal.language")} title={t("portal.language")} aria-haspopup="menu" aria-expanded={openMenu} aria-controls={openMenu ? menuId : undefined} onClick={() => setOpen((v) => !v)}>
        <Languages size={16} aria-hidden="true" />
      </button>
      {openMenu && (
        <div className="lang-menu" role="menu" id={menuId} aria-label={t("portal.language")}>
          {LOCALE_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              role="menuitemradio"
              aria-checked={tag === locale}
              lang={LOCALES[tag].tag}
              className="lang-item ol-chip"
              onClick={() => {
                setLocale(tag);
                setOpen(false);
              }}
            >
              <span>{LOCALES[tag].native}</span>
              {tag === locale && <Check size={13} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** The signed-in client's way out, named by their company (in the studio's preview it ends the preview). */
function AccountHost() {
  const { t } = useI18n();
  const company = usePortal((s) => s.me?.company ?? null);
  const preview = useUi((s) => s.preview !== null);
  if (company === null) return null;
  return (
    <button type="button" className="portal-signout ol-gi" aria-label={t("portal.signOut", { company })} title={t("portal.signOut", { company })} onClick={() => (preview ? endPreview() : void signOut())}>
      <LogOut size={14} aria-hidden="true" />
      {company}
    </button>
  );
}

function ThemeHost() {
  const { t } = useI18n();
  const dark = useUi((s) => s.theme === "dark");
  const signedIn = usePortal((s) => s.me?.company != null);
  return (
    <button type="button" className={`icon-btn ol-gi${signedIn ? "" : " first-end"}`} aria-label={t("frame.theme")} title={t("frame.theme")} onClick={toggleTheme}>
      {dark ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
    </button>
  );
}

export const HOST_DRAWERS: { readonly [K in HostId]: () => ReactNode | typeof HOST_OFF } = {
  account: () => <AccountHost />,
  theme: () => <ThemeHost />,
  language: () => <LanguageMenu />,
};

export function Host({ id }: { id: HostId }): ReactNode {
  const drawn = HOST_DRAWERS[id]();
  return drawn === HOST_OFF ? null : drawn;
}
