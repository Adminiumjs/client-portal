/**
 * One of the studio's legal pages (`legal/<page>`), a rules screen: the legal notice and the privacy notice as the
 * studio wrote them in Adminium (drawn through legal-kit's small Markdown, never as HTML), the legal notice with the
 * business Adminium serves; and, while the studio sells to consumers in the EU, the statutory withdrawal information
 * for a service with the model form, naming the studio. "Back" returns to the screen the page was opened from.
 * Product research, not legal advice.
 */
import type { Block, Inline } from "@adminiumjs/legal-kit";
import { ArrowLeft } from "lucide-react";
import { Fragment } from "react";

import { useI18n } from "../../i18n/index.tsx";
import { MODEL_FORM, traderLine, WITHDRAWAL_INFO, withTrader } from "../../legal/texts.ts";
import type { Tag } from "../../manifest/labels.ts";
import { usePortal } from "../../state/portal.ts";
import { go, useUi } from "../../state/ui.ts";
import NotFound from "./NotFound.tsx";
import { blocksOf, euPartsOn, kitLocale, pageName, written } from "./legal.ts";

/** A line's words, its links as real links (a web address in a new tab). */
function Words({ parts }: { parts: readonly Inline[] }) {
  return (
    <>
      {parts.map((part, i) =>
        part.kind === "link" ? (
          <a key={i} href={part.href} {...(/^https?:/.test(part.href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
            {part.text}
          </a>
        ) : (
          <Fragment key={i}>{part.text}</Fragment>
        ),
      )}
    </>
  );
}

/** Blocks of the small Markdown, as text: the text's own headings sit one level under the page's title. */
export function LegalBlocks({ blocks }: { blocks: readonly Block[] }) {
  return (
    <div className="cl-legal-text" dir="auto">
      {blocks.map((block, i) => {
        switch (block.kind) {
          case "heading": {
            const H = `h${String(Math.min(4, 1 + Math.max(1, block.level - 1)))}` as "h2" | "h3" | "h4";
            return <H key={i}>{block.text}</H>;
          }
          case "para":
            return (
              <p key={i}>
                <Words parts={block.text} />
              </p>
            );
          case "list": {
            const L = block.ordered ? "ol" : "ul";
            return (
              <L key={i}>
                {block.items.map((item, j) => (
                  <li key={j}>
                    <Words parts={item} />
                  </li>
                ))}
              </L>
            );
          }
        }
      })}
    </div>
  );
}

/** The statutory withdrawal information for a service and the model form, naming the studio. */
function Withdrawal({ trader }: { trader: string }) {
  const tag = kitLocale() as Tag;
  const info = withTrader(WITHDRAWAL_INFO[tag], trader);
  const form = MODEL_FORM[tag];
  return (
    <div className="cl-legal-text" dir="auto">
      {info.sections.map((s) => (
        <Fragment key={s.heading}>
          <h2>{s.heading}</h2>
          {s.paras.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </Fragment>
      ))}
      {info.translation !== null && <p className="cl-fine">{info.translation}</p>}
      <div className="cl-legal-form" role="group" aria-labelledby="cl-model-form">
        <h2 id="cl-model-form">{form.title}</h2>
        <p>{form.intro}</p>
        <p>{form.to.replace("{to}", trader)}</p>
        {form.lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
        <p className="cl-fine">{form.note}</p>
        {form.translation !== null && <p className="cl-fine">{form.translation}</p>}
      </div>
    </div>
  );
}

export default function LegalPage() {
  const { t } = useI18n();
  const page = useUi((s) => s.legalPage) ?? "legal-notice";
  const from = useUi((s) => s.legalFrom);
  const signedIn = usePortal((s) => s.me !== null);
  const settings = usePortal((s) => s.studio?.settings ?? null);
  const legal = usePortal((s) => s.studio?.legal);
  const studio = settings?.name ?? "";
  if (page === "withdrawal" && !euPartsOn(settings)) return <NotFound />;
  const identity = legal?.identity ?? null;
  const trader = traderLine(identity?.name ?? studio, identity?.address ?? settings?.address ?? null, identity?.email ?? settings?.reply_to ?? null);
  const text = page === "withdrawal" || legal === undefined ? null : legal.texts[page === "privacy" ? "privacy" : "legal_notice"];
  return (
    <section className="screen ol-screen cl-page" data-screen="client-legal" aria-labelledby="cl-legal-title">
      <button type="button" className="btn ol-gi btn--small cl-back" onClick={() => go(from ?? (signedIn ? "home" : "find"))}>
        <ArrowLeft size={15} aria-hidden="true" />
        {t("client.legal.back")}
      </button>
      <article className="cl-card cl-legal">
        <span className="cl-kicker">{studio}</span>
        <h1 className="cl-h1" id="cl-legal-title">
          {pageName(page)}
        </h1>
        {page === "withdrawal" ? (
          <Withdrawal trader={trader} />
        ) : legal !== undefined && written(legal, page) ? (
          <LegalBlocks blocks={blocksOf(text ?? "")} />
        ) : (
          <p className="cl-fine">{t("client.legal.notWritten", { studio })}</p>
        )}
        {page === "legal-notice" && trader !== "" && (
          <div className="cl-legal-text">
            <h2>{t("client.legal.business")}</h2>
            <p>{trader}</p>
          </div>
        )}
      </article>
    </section>
  );
}
