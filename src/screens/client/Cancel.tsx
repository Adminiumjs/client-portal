/**
 * "Cancel a contract" (section 356a BGB; product research, not legal advice): a client who made a contract with the
 * studio as a consumer keeps the 14-day right of withdrawal for a service, and uses it here without signing in. Two
 * steps, as the law asks: the declaration typed (name, the proposal's number, the whole contract or part of it, an
 * address for the receipt), then shown back with the locked "Confirm the cancellation" press. Adminium keeps it as
 * typed and answers alike whether a proposal of that number exists or not, with a receipt to the address typed; the
 * studio checks it against the proposal. Shown while the studio sells to consumers in the EU, on an install whose
 * config has the door.
 *
 * The browser's check is the legal kit's (`checkWithdrawal`); Adminium holds the stored row to the same rules and its
 * answer wins.
 */
import { checkWithdrawal, kitSetIn, WITHDRAWAL_BUTTONS, type FieldProblem, type WithdrawField } from "@adminiumjs/legal-kit";
import { ArrowLeft, Send } from "lucide-react";
import { useState } from "react";

import { Alert, Button } from "../../components/ui.tsx";
import { PortError, type WithdrawalReceipt } from "../../data/ports.ts";
import { useI18n } from "../../i18n/index.tsx";
import { heldPortalPort, usePortal } from "../../state/portal.ts";
import { go, useUi } from "../../state/ui.ts";
import NotFound from "./NotFound.tsx";
import { euPartsOn } from "./legal.ts";

interface Values {
  name: string;
  order_ref: string;
  scope: "all" | "some";
  which: string;
  email: string;
}

const ORDER: WithdrawField[] = ["name", "order_ref", "which", "email"];

const BLANK: Values = { name: "", order_ref: "", scope: "all", which: "", email: "" };

export default function Cancel() {
  const { t, locale, legal } = useI18n();
  const settings = usePortal((s) => s.studio?.settings ?? null);
  const from = useUi((s) => s.legalFrom);
  const signedIn = usePortal((s) => s.me !== null);
  const [values, setValues] = useState<Values>(BLANK);
  const [errs, setErrs] = useState<Partial<Record<WithdrawField | "send", string>>>({});
  const [step, setStep] = useState<"form" | "check" | "done">("form");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<WithdrawalReceipt | null>(null);
  const port = heldPortalPort();
  const withdraw = port?.withdraw;
  if (!euPartsOn(settings) || withdraw === undefined) return <NotFound />;
  const studio = settings?.name ?? "";
  // The kit's own in its languages; in a language the server added, its English under the words written there.
  const buttons = kitSetIn(WITHDRAWAL_BUTTONS, "withdrawalButtons", locale, legal);

  const words = (problem: FieldProblem): string =>
    problem === "missing" ? t("client.cancel.missing") : problem === "too-long" ? t("client.cancel.tooLong") : problem === "digits" ? t("client.cancel.digits") : problem === "email" ? t("client.cancel.badEmail") : t("client.cancel.plain");

  const set = (field: keyof Values, value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    setErrs((e) => {
      const next = { ...e };
      delete next[field as WithdrawField];
      delete next.send;
      return next;
    });
  };

  const next = () => {
    const found = checkWithdrawal({ name: values.name, order_ref: values.order_ref, scope: values.scope, which: values.scope === "some" ? values.which : null, email: values.email });
    const out: typeof errs = {};
    for (const field of ORDER) {
      const problem = found[field];
      if (problem !== undefined) out[field] = words(problem);
    }
    setErrs(out);
    if (Object.keys(out).length === 0) setStep("check");
  };

  const send = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const receipt = await withdraw({
        name: values.name.trim(),
        order_ref: values.order_ref.trim(),
        scope: values.scope,
        which: values.scope === "some" ? values.which.trim() : null,
        email: values.email.trim().toLowerCase(),
        language: locale,
      });
      setDone(receipt);
      setStep("done");
    } catch (error) {
      const code = error instanceof PortError ? error.code : null;
      const limited = code === "PUBLIC_LIMIT_REACHED" || code === "PUBLIC_RATE_LIMITED" || code === "RATE_LIMITED";
      setErrs({ send: limited ? t("client.cancel.limit", { email: settings?.reply_to ?? "" }) : t("client.cancel.failed") });
    } finally {
      setBusy(false);
    }
  };

  const field = (name: "name" | "order_ref" | "which" | "email", label: string, type = "text") => (
    <label className="cl-field">
      <span className="cl-label">{label}</span>
      <input
        id={`cl-wd-${name}`}
        className="input ol-fld"
        type={type}
        autoComplete={name === "email" ? "email" : name === "name" ? "name" : "off"}
        value={values[name]}
        aria-invalid={errs[name] !== undefined}
        aria-describedby={errs[name] !== undefined ? `cl-wd-${name}-err` : undefined}
        onChange={(e) => set(name, e.target.value)}
      />
      {errs[name] !== undefined && (
        <span className="field-error" id={`cl-wd-${name}-err`}>
          {errs[name]}
        </span>
      )}
    </label>
  );

  return (
    <section className="screen ol-screen cl-page" data-screen="client-cancel" aria-labelledby="cl-cancel-title">
      <button type="button" className="btn ol-gi btn--small cl-back" onClick={() => go(from ?? (signedIn ? "home" : "find"))}>
        <ArrowLeft size={15} aria-hidden="true" />
        {t("client.legal.back")}
      </button>
      <article className="cl-card cl-legal">
        <span className="cl-kicker">{studio}</span>
        <h1 className="cl-h1" id="cl-cancel-title">
          {step === "done" ? t("client.cancel.doneTitle") : step === "check" ? t("client.cancel.checkTitle") : buttons.start}
        </h1>
        {step === "form" && (
          <>
            <p className="cl-fine">{t("client.cancel.lead", { studio })}</p>
            <div className="cl-legal-fields">
              {field("name", t("client.cancel.name"))}
              {field("order_ref", t("client.cancel.ref"))}
              <div className="cl-legal-scope" role="radiogroup" aria-label={t("client.cancel.which")}>
                {(["all", "some"] as const).map((scope) => (
                  <label key={scope} className="cl-tick">
                    <input type="radio" name="cl-wd-scope" checked={values.scope === scope} onChange={() => setValues((v) => ({ ...v, scope }))} />
                    <span>{scope === "all" ? t("client.cancel.all") : t("client.cancel.some")}</span>
                  </label>
                ))}
              </div>
              {values.scope === "some" && field("which", t("client.cancel.which"))}
              {field("email", t("client.cancel.email"), "email")}
            </div>
            <div className="cl-row-wrap">
              <Button kind="primary" onClick={next}>
                {t("client.cancel.next")}
              </Button>
            </div>
          </>
        )}
        {step === "check" && (
          <>
            <dl className="cl-legal-check">
              <dt>{t("client.cancel.name")}</dt>
              <dd>{values.name}</dd>
              <dt>{t("client.cancel.ref")}</dt>
              <dd>{values.order_ref}</dd>
              <dt>{t("client.cancel.which")}</dt>
              <dd>{values.scope === "all" ? t("client.cancel.all") : values.which}</dd>
              <dt>{t("client.cancel.email")}</dt>
              <dd>{values.email}</dd>
            </dl>
            {errs.send !== undefined && <Alert>{errs.send}</Alert>}
            <div className="cl-row-wrap">
              <Button kind="primary" icon={Send} busy={busy} onClick={() => void send()}>
                {buttons.confirm}
              </Button>
              <Button onClick={() => setStep("form")}>{t("client.cancel.change")}</Button>
            </div>
          </>
        )}
        {step === "done" && done !== null && (
          <p role="status">{t("client.cancel.doneBody", { ref: done.number ?? "", at: done.received_at ?? "", email: values.email })}</p>
        )}
      </article>
    </section>
  );
}
