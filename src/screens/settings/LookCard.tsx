/**
 * THE STUDIO'S LOOK (the skin card, tier B): how the clients' pages look, set by a manager on the desk's Settings.
 *
 *   - The look: the studio's own, Editorial or Atelier (tokens only: colours, faces, corners).
 *   - The accent, light and dark, typed as #rrggbb: each is held to AA by the kit (`app/brand.ts`) over the look
 *     picked; the card shows the colour that will be drawn, and says when it was moved to read.
 *   - The line under the studio's name.
 *   - Preview: the clients' pages in a new tab with these values, unsaved ("Preview: not live"); "Make it live" there
 *     saves as Save does (`app/lookPreview.ts`, the kit's handshake).
 *
 * Only a manager may change it (Adminium refuses anyone else's write); everyone else reads it as it is.
 *
 * When the clients' pages wear a skin package of the studio's own (their served `surface-config.json`), the card says
 * so over the look picked: worn (chosen in Studio › Skins), or chosen by the server's admin for every portal. The
 * link to Studio › Skins shows only to someone Adminium's bootstrap says manages Studio (`manifests.manage`).
 */
import { ArrowUpRight, Eye, Package, Palette, Scale } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import { heldAccent } from "../../app/brand.ts";
import { isLook } from "../../app/looks.ts";
import { clientsAddress, lookHost, type LookValues } from "../../app/lookPreview.ts";
import { Button } from "../../components/ui.tsx";
import type { SkinPackage } from "../../data/ports.ts";
import type { Settings } from "../../data/types.ts";
import { useI18n } from "../../i18n/index.tsx";
import { saveStudioSettings } from "../../state/actions.ts";
import { deskWrites, loadSystemActions, useHoldsSystemAction } from "../../state/desk.ts";
import { toast } from "../../state/ui.ts";
import { DEMO } from "../../surface.ts";

const LOOKS = [
  { id: "outline", key: "settings.look.own" },
  { id: "editorial", key: "settings.look.editorial" },
  { id: "atelier", key: "settings.look.atelier" },
] as const;

/** Studio's Skins, in the Adminium this desk runs in (a new tab, as the desk's other Adminium links). */
export const STUDIO_SKINS = "/studio/add-ons#skins";

const HEX = /^#[0-9a-fA-F]{6}$/;
const blank = (v: string): string | null => (v.trim() === "" ? null : v.trim());
const valuesOf = (s: Settings | null): LookValues => ({ tagline: s?.tagline ?? null, accent: s?.accent ?? null, accent_dark: s?.accent_dark ?? null, look: s?.look ?? null });

function Swatch({ colour }: { colour: string }): ReactNode {
  return <span className="set-swatch" aria-hidden="true" style={{ background: colour }} />;
}

/**
 * The studio's own skin package over the look, when the clients' pages wear one: whose choice it is, and (for
 * someone who manages Studio) the way to Studio's Skins. Nothing while none is worn, or where nothing says (the demo).
 */
export function PackageNote({ look }: { look: Settings["look"] | null | undefined }): ReactNode {
  const { t } = useI18n();
  const [pkg, setPkg] = useState<SkinPackage | null>(null);
  const studio = useHoldsSystemAction("manifests.manage");
  useEffect(() => {
    let writes: ReturnType<typeof deskWrites>;
    try {
      writes = deskWrites();
    } catch {
      return;
    }
    const read = writes.skinPackage;
    if (typeof read !== "function" || typeof window === "undefined") return;
    let on = true;
    void read
      .call(writes, clientsAddress(window.location.pathname, window.location.origin))
      .then((found) => {
        if (!on) return;
        setPkg(found);
        if (found !== null) void loadSystemActions();
      })
      .catch(() => undefined);
    return () => {
      on = false;
    };
  }, []);
  if (pkg === null) return null;
  const skin = look === "editorial" ? t("settings.look.editorial") : look === "atelier" ? t("settings.look.atelier") : t("settings.look.package.ownLook");
  return (
    <div className="set-look-package" role="note">
      <Package size={16} aria-hidden="true" />
      <p>{t(pkg.server ? "settings.look.package.server" : "settings.look.package.worn", { name: pkg.name, skin })}</p>
      {studio === true && (
        <a className="btn btn--small ol-gi set-look-package-link" href={STUDIO_SKINS} target="_blank" rel="noopener">
          <ArrowUpRight size={15} aria-hidden="true" />
          {t("settings.look.package.open")}
        </a>
      )}
    </div>
  );
}

export function LookCard({ settings, manager, card }: { settings: Settings | null; manager: boolean; card: (props: { icon: typeof Palette; title: string; sub: string; children: ReactNode }) => ReactNode }) {
  const { t } = useI18n();
  const base = useId();
  const [draft, setDraft] = useState<LookValues>(() => valuesOf(settings));
  const [busy, setBusy] = useState(false);
  useEffect(() => setDraft(valuesOf(settings)), [settings?.tagline, settings?.accent, settings?.accent_dark, settings?.look]);
  // Every open preview tab follows what the card holds as the manager types.
  useEffect(() => host.current?.push(), [draft]);
  // The preview tabs this card opens ask it for the values it holds now, and may ask it to save them.
  const host = useRef<ReturnType<typeof lookHost> | null>(null);
  const current = useRef(draft);
  current.current = draft;
  const bad = (v: string | null) => v !== null && !HEX.test(v);
  const save = async (): Promise<boolean> => {
    const v = current.current;
    if (bad(v.accent) || bad(v.accent_dark)) {
      toast(t("settings.look.badHex"), { tone: "warn" } as never);
      return false;
    }
    setBusy(true);
    const out = await saveStudioSettings({ tagline: v.tagline, accent: v.accent, accent_dark: v.accent_dark, look: (v.look === "outline" ? null : v.look) as Settings["look"] });
    setBusy(false);
    if (out.ok) toast(t("settings.look.saved"));
    return out.ok;
  };

  useEffect(() => {
    host.current = lookHost(() => current.current, save);
    return () => host.current?.stop();
  }, []);
  const look = isLook(draft.look) ? draft.look : null;
  const held = heldAccent({ accent: HEX.test(draft.accent ?? "") ? draft.accent : null, accent_dark: HEX.test(draft.accent_dark ?? "") ? draft.accent_dark : null }, look);
  const moved = (typed: string | null, drawn: string | undefined) => typed !== null && HEX.test(typed) && drawn !== undefined && drawn.toLowerCase() !== typed.toLowerCase();
  const field = (key: "accent" | "accent_dark", label: string, drawn: string | undefined) => (
    <label className="field" htmlFor={`${base}-${key}`}>
      <span className="field-label">{label}</span>
      <span className="set-accent">
        <input id={`${base}-${key}`} className="input ol-fld" dir="ltr" value={draft[key] ?? ""} placeholder="#rrggbb" disabled={!manager} aria-invalid={bad(draft[key])} onChange={(e) => setDraft((d) => ({ ...d, [key]: blank(e.target.value) }))} />
        {drawn !== undefined && <Swatch colour={drawn} />}
      </span>
      <span className="field-hint">{moved(draft[key], drawn) ? t("settings.look.moved", { colour: drawn! }) : t("settings.look.hex")}</span>
    </label>
  );
  return card({
    icon: Palette,
    title: t("settings.look.title"),
    sub: t("settings.look.lead"),
    children: (
      <div className="set-look">
        <PackageNote look={settings?.look} />
        <div className="set-look-choices" role="radiogroup" aria-label={t("settings.look.look")}>
          {LOOKS.map((l) => (
            <label key={l.id} className="set-look-choice">
              <input type="radio" name={`${base}-look`} disabled={!manager} checked={(draft.look ?? "outline") === l.id} onChange={() => setDraft((d) => ({ ...d, look: l.id === "outline" ? null : l.id }))} />
              <span>{t(l.key)}</span>
            </label>
          ))}
        </div>
        <label className="field" htmlFor={`${base}-tagline`}>
          <span className="field-label">{t("settings.look.tagline")}</span>
          <input id={`${base}-tagline`} className="input ol-fld" maxLength={60} value={draft.tagline ?? ""} disabled={!manager} onChange={(e) => setDraft((d) => ({ ...d, tagline: blank(e.target.value) }))} />
        </label>
        {field("accent", t("settings.look.accent"), held?.light.accent)}
        {field("accent_dark", t("settings.look.accentDark"), held?.dark.accent)}
        {manager && (
          <div className="set-card-foot">
            {/* The website's demo has no clients' address of its own to open: its card offers no preview tab. */}
            {!DEMO && (
            <Button
              icon={Eye}
              size="small"
              onClick={() => {
                if (host.current !== null) window.open(`${clientsAddress(window.location.pathname, window.location.origin)}#look-preview=${host.current.issue()}`, "_blank");
              }}
            >
              {t("settings.look.preview")}
            </Button>
            )}
            <Button kind="primary" size="small" busy={busy} onClick={() => void save()}>
              {t("settings.look.save")}
            </Button>
          </div>
        )}
      </div>
    ),
  });
}

/**
 * Selling to consumers in the EU (off by default): the switch the consumer parts follow, and the studio's address the
 * withdrawal information, its form and the legal notice name. A manager's.
 */
export function LawCard({ settings, manager, card }: { settings: Settings | null; manager: boolean; card: (props: { icon: typeof Palette; title: string; sub: string; children: ReactNode }) => ReactNode }) {
  const { t } = useI18n();
  const base = useId();
  const [address, setAddress] = useState(settings?.address ?? "");
  const [busy, setBusy] = useState(false);
  useEffect(() => setAddress(settings?.address ?? ""), [settings?.address]);
  const on = settings?.sells_eu === true;
  const save = async (patch: Partial<Settings>) => {
    setBusy(true);
    const out = await saveStudioSettings(patch);
    setBusy(false);
    if (out.ok) toast(t("settings.look.saved"));
  };
  return card({
    icon: Scale,
    title: t("settings.law.title"),
    sub: t("settings.law.lead"),
    children: (
      <div className="set-look">
        <label className="set-look-choice">
          <input type="checkbox" checked={on} disabled={!manager || busy} onChange={() => void save({ sells_eu: !on })} />
          <span>{t("settings.law.sellsEu")}</span>
        </label>
        <label className="field" htmlFor={`${base}-address`}>
          <span className="field-label">{t("settings.law.address")}</span>
          <input id={`${base}-address`} className="input ol-fld" maxLength={300} value={address} disabled={!manager} onChange={(e) => setAddress(e.target.value)} />
          <span className="field-hint">{t("settings.law.addressHint")}</span>
        </label>
        {manager && (
          <div className="set-card-foot">
            <Button kind="primary" size="small" busy={busy} onClick={() => void save({ address: blank(address) })}>
              {t("settings.look.save")}
            </Button>
          </div>
        )}
      </div>
    ),
  });
}
