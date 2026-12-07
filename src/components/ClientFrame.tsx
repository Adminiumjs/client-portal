/**
 * The clients' frame: the owner's one line (none by default), the header (the
 * studio's mark and name over "Client portal", the signed-in client's company
 * as the sign-out button, light or dark, the page's language), the page in one
 * column, the footer with how to reach the studio, then the legal band.
 *
 * The announcement, header and footer are skin slots (`src/skin/`): the look
 * in force draws them from the props the page gives (the studio's own look,
 * `skin/outline.tsx`, until a skin is worn). The preview bar and the legal
 * band are never a slot.
 *
 * In the studio's "preview as the client" a banner says whose view this is and
 * leads back to the studio; the sign-out button then ends the preview.
 *
 * Everything about the studio here is what anyone may read (its name, mark,
 * reply-to address and phone) — nothing about any client before sign-in.
 */
import { useEffect, type ReactNode } from "react";
import { ArrowLeft, Eye } from "lucide-react";

import { useI18n } from "../i18n/index.tsx";
import { usePortal } from "../state/portal.ts";
import { endPreview, useUi } from "../state/ui.ts";
import { useAnnouncement, useBrand, useFooter } from "../skin/build.ts";
import { Slot } from "../skin/slot.tsx";
import { SKIN, StudioSkin } from "../skin/kit.tsx";
import { screenName } from "../skin/props.ts";
import { LegalBand } from "./LegalBand.tsx";
import { PreviewBand as LookPreviewBand } from "./PreviewBand.tsx";
import { applyBrand } from "../app/brand.ts";
import { previewsLook } from "../app/lookPreview.ts";
import { wornLook } from "../app/looks.ts";

function PreviewBar() {
  const { t } = useI18n();
  const preview = useUi((s) => s.preview);
  const contact = usePortal((s) => s.me?.contact_name ?? "");
  if (preview === null) return null;
  return (
    <div className="preview-bar ol-noprint" role="status">
      <div className="preview-bar-inner">
        <Eye size={15} aria-hidden="true" />
        <span className="preview-line">{t("portal.preview", { first: contact.split(" ")[0] ?? contact })}</span>
        <button type="button" className="btn btn--small ol-gi" onClick={endPreview}>
          <ArrowLeft size={13} aria-hidden="true" />
          {t("portal.previewBack")}
        </button>
      </div>
    </div>
  );
}

export default function ClientFrame({ children }: { children: ReactNode }) {
  const { locale } = useI18n();
  const view = useUi((s) => s.view);
  // Every clients' screen is a rules screen (tier B): a skin draws the frame, never inside the main.
  const rules = SKIN.isRulesScreen(screenName(view));
  const brand = useBrand();
  const footer = useFooter();
  const announcement = useAnnouncement();
  const accent = usePortal((s) => s.studio?.settings?.accent ?? null);
  const accentDark = usePortal((s) => s.studio?.settings?.accent_dark ?? null);
  const chosen = usePortal((s) => s.studio?.settings?.look ?? null);
  // A preview tab's unsaved look, else the look a preview or throwaway server's config names for this load, else the
  // studio's saved choice. A studio's own skin package, when one is worn, is the look instead (the kit's start-up wears it).
  const worn = wornLook(chosen, previewsLook());
  const look = SKIN.getState().skin === null ? worn : null;
  // The look the studio picked (tokens only), worn on the root while the clients' pages are drawn.
  useEffect(() => {
    if (look === null) return;
    document.documentElement.dataset["look"] = look;
    return () => {
      delete document.documentElement.dataset["look"];
    };
  }, [look]);
  // The owner's accent, held to AA over the look worn, while the clients' pages are drawn.
  useEffect(() => applyBrand({ accent, accent_dark: accentDark }, look), [accent, accentDark, look]);
  return (
    <StudioSkin view={view} language={locale}>
      <div className="portal">
        <LookPreviewBand />
        {announcement === null ? null : <Slot id="announcement" props={announcement} />}
        <Slot id="header" props={{ brand }} />
        <PreviewBar />
        <main id="main" className="portal-main" {...(rules ? { "data-kit-rules-main": "" } : {})}>
          <div className="portal-main-inner">{children}</div>
        </main>
        <Slot id="footer" props={footer} />
        <LegalBand />
      </div>
    </StudioSkin>
  );
}
