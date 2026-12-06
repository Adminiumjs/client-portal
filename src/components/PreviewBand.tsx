/**
 * "Preview: not live": the band over the clients' pages while they show a manager's unsaved look (the desk's Look card
 * opened this tab). "Make it live" saves it as the card's Save does; "Close preview" closes the tab. Drawn by the page,
 * above every slot.
 */
import type { ReactNode } from "react";

import { askMakeLive, closePreview, usePreview } from "../app/lookPreview.ts";
import { useI18n } from "../i18n/index.tsx";

export function PreviewBand(): ReactNode {
  const { t } = useI18n();
  const preview = usePreview((s) => s.preview);
  if (preview === null) return null;
  const said = preview.state === "saving" ? t("portal.previewSaving") : preview.state === "live" ? t("portal.previewIsLive") : preview.state === "failed" ? t("portal.previewFailed") : null;
  return (
    <div className="portal-look-preview ol-noprint" role="region" aria-label={t("portal.previewLook")} data-preview-band="">
      <strong>{t("portal.previewLook")}</strong>
      {said === null ? null : (
        <span role="status" aria-live="polite">
          {said}
        </span>
      )}
      <span className="portal-look-preview-do">
        {preview.state !== "live" && (
          <button type="button" className="btn btn--small ol-gi" disabled={preview.state === "saving"} onClick={askMakeLive}>
            {t("portal.previewLive")}
          </button>
        )}
        <button type="button" className="btn btn--small ol-gi" onClick={closePreview}>
          {t("portal.previewClose")}
        </button>
      </span>
    </div>
  );
}
