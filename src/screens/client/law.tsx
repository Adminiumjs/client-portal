/**
 * The press that accepts a proposal: the kit's contract button.
 *
 * Accepting a proposal on the portal forms the contract and makes the
 * project's invoices payable ("We'll start the project and send the first
 * invoice"), so the press is drawn as the kit's locked button (Q18: its words
 * always on, whoever the client is): the kit's own words for accepting a
 * quote and signing it ("Accept and sign" / "Angebot zahlungspflichtig
 * annehmen und unterschreiben", never the amount), in the studio's own face,
 * in the accent in force, outside every skin's reach. Signing a proposal the
 * studio already marked accepted (by e-mail, a call, a meeting) forms nothing
 * new and keeps the plain "Sign"; paying an invoice forms no contract either.
 *
 * Never natively disabled: until a name is typed and the terms ticked it is
 * `aria-disabled`, greyed; while it sends it is `aria-busy`.
 */
import { buttonWords } from "@adminiumjs/legal-kit";
import { ContractButton } from "@adminiumjs/skin-kit/react";
import { LoaderCircle, PenLine } from "lucide-react";
import type { ReactNode } from "react";

import { useI18n } from "../../i18n/index.tsx";
import { isLocaleTag } from "../../i18n/locales.ts";

/** The kit's words for accepting a proposal and signing it, in the page's language (English where the kit has none). */
export function acceptWords(locale: string): string {
  return buttonWords("acceptQuoteAndSign", isLocaleTag(locale) ? locale : "en-US");
}

export function AcceptButton({ ready, busy, onClick }: { ready: boolean; busy: boolean; onClick: () => void }): ReactNode {
  const { locale } = useI18n();
  return (
    <ContractButton
      type="button"
      className={`cl-btn-sign cl-contract${ready ? "" : " is-off"}`}
      onClick={onClick}
      unavailable={!ready}
      busy={busy}
      icon={busy ? <LoaderCircle size={18} aria-hidden="true" className="btn-spin" /> : <PenLine size={18} aria-hidden="true" />}
    >
      {acceptWords(locale)}
    </ContractButton>
  );
}
