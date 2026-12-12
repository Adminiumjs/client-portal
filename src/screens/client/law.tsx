/**
 * The press that accepts a proposal: the kit's contract button.
 *
 * Accepting a proposal on the portal forms the contract and makes the
 * project's invoices payable ("We'll start the project and send the first
 * invoice"), so the press is drawn as the kit's locked button (its words
 * always on, whoever the client is): the kit's own words for accepting a
 * quote and signing it ("Accept and sign" / "Angebot zahlungspflichtig
 * annehmen und unterschreiben", never the amount), in the studio's own face,
 * in the accent in force, outside every skin's reach. Signing a proposal the
 * studio already marked accepted (by e-mail, a call, a meeting) forms nothing
 * new and keeps the plain "Sign"; paying an invoice forms no contract either.
 *
 * Never natively disabled: until a name is typed and the terms ticked it is
 * `aria-disabled`, greyed; while it sends it is `aria-busy`.
 *
 * The words go through the kit's resolver (`kitSetIn`): in the kit's eight
 * languages its own, locked whatever anyone wrote; in a language the server
 * added (Adminium 0.3.99), the kit's English with the words a person wrote
 * there laid over it (`buttons.acceptQuoteAndSign`, from `_words/legal`).
 */
import { BUTTON_WORDS, kitSetIn } from "@adminiumjs/legal-kit";
import { ContractButton } from "@adminiumjs/skin-kit/react";
import { LoaderCircle, PenLine } from "lucide-react";
import type { ReactNode } from "react";

import { useI18n } from "../../i18n/index.tsx";

/**
 * The kit's words for accepting a proposal and signing it, in the page's language: the kit's own in its languages,
 * else its English under the words written on the server (`written`, by the kit's ids).
 */
export function acceptWords(locale: string, written: Readonly<Record<string, string>> = {}): string {
  return kitSetIn(BUTTON_WORDS, "buttons", locale, written).acceptQuoteAndSign;
}

export function AcceptButton({ ready, busy, onClick }: { ready: boolean; busy: boolean; onClick: () => void }): ReactNode {
  const { locale, legal } = useI18n();
  return (
    <ContractButton
      type="button"
      className={`cl-btn-sign cl-contract${ready ? "" : " is-off"}`}
      onClick={onClick}
      unavailable={!ready}
      busy={busy}
      icon={busy ? <LoaderCircle size={18} aria-hidden="true" className="btn-spin" /> : <PenLine size={18} aria-hidden="true" />}
    >
      {acceptWords(locale, legal)}
    </ContractButton>
  );
}
