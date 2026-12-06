/**
 * The clients' pages behind their surface's gate (`../../app/gate.ts`): closed (the owner switched this address off),
 * or for invited clients only and the one signed in is not among them. How to reach the studio, read on every surface;
 * the legal band stays under it.
 */
import { CircleSlash, LogIn } from "lucide-react";

import { useGate } from "../../app/gate.ts";
import { DeadEnd } from "../../components/DeadEnd.tsx";
import { Button } from "../../components/ui.tsx";
import { useI18n } from "../../i18n/index.tsx";
import { signOut } from "../../state/clientActions.ts";
import { usePortal } from "../../state/portal.ts";

export default function Gated() {
  const { t } = useI18n();
  const gate = useGate();
  const settings = usePortal((s) => s.studio?.settings ?? null);
  const studio = settings?.name ?? "";
  const email = settings?.reply_to ?? "";
  return (
    <section data-screen="client-gated" data-gate={gate ?? ""} aria-labelledby="client-gated">
      <DeadEnd
        card
        badge={CircleSlash}
        title={gate === "closed" ? t("portal.gateClosedTitle") : t("portal.gateInvitedTitle")}
        body={email === "" ? "" : t("portal.gateContactUs", { studio, email })}
        titleId="client-gated"
        actions={
          gate === "not-member" ? (
            <Button icon={LogIn} onClick={() => void signOut()}>
              {t("portal.gateOtherAddress")}
            </Button>
          ) : undefined
        }
      />
    </section>
  );
}
