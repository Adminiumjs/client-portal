/**
 * The legal band: the legal pages' links after the footer, on every clients' screen, outside every skin slot (a skin
 * may repeat the links in its footer, never replace them). The pages the studio has written, and while it sells to
 * consumers in the EU the withdrawal information and "Cancel a contract". Nothing to link: no band at all.
 */
import { useI18n } from "../i18n/index.tsx";
import { hrefOf } from "../skin/routes.ts";
import { follow } from "../skin/routes.ts";
import { useBandLinks } from "../skin/build.ts";
import { useUi } from "../state/ui.ts";

export function LegalBand() {
  const { t } = useI18n();
  const links = useBandLinks();
  const view = useUi((s) => s.view);
  const page = useUi((s) => s.legalPage);
  if (links.length === 0) return null;
  return (
    <nav className="portal-band ol-noprint" aria-label={t("client.legal.band")} data-kit-band="" data-legal-band="">
      <ul>
        {links.map((l) => {
          const current = (l.to === "cancel" && view === "cancel") || (view === "legal" && page === l.to);
          return (
            <li key={l.to}>
              <a
                href={hrefOf(l.to)}
                {...(current ? { "aria-current": "page" as const } : {})}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  follow(l.to);
                }}
              >
                {l.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
