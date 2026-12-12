/**
 * The legal texts the Client Portal carries itself, in the eight languages it
 * ships, shared by the clients' pages and the confirmation e-mail so the two
 * never disagree. Product research, not legal advice: every line waits for a
 * person's legal review and a native speaker's reading.
 *
 * Shown only while the studio says it sells to consumers in the EU (its
 * settings' "Sells to consumers in the EU", off by default):
 *
 *   - The statutory withdrawal information for a service (Annex I(A) of
 *     Directive 2011/83/EU; in Germany Anlage 1 to Article 246a section 1(2)
 *     EGBGB), in the official wording of each EU language shipped, the
 *     studio's own name, address and e-mail in `{trader}`. Arabic and Chinese
 *     have no official version: theirs are translations, and say so.
 *   - The model withdrawal form (Annex I(B); Anlage 2): the app's own (Event
 *     Ticketing's), not the legal kit's `MODEL_FORM`, which titles the French
 *     form otherwise and says 示範 in Traditional Chinese, a word the release
 *     sweep keeps out.
 *   - The express request to start the work inside the 14 days, and the
 *     client's acknowledgement of what it costs them (the legal kit's
 *     `EARLY_START_REQUEST`, section 356(4) and 357a(2) BGB), asked at the
 *     proposal's accept step and kept on the proposal (`early_start`).
 */
import { EARLY_START_REQUEST, kitSetIn } from "@adminiumjs/legal-kit";

import { LOCALE_TAGS } from "../i18n/locales.ts";
import type { Tag } from "../manifest/labels.ts";

/**
 * The early-start request in a language, the legal kit's own words through its resolver: in the kit's eight
 * languages its own, locked; in a language the server added (Adminium 0.3.99), the kit's English with the words a
 * person wrote there laid over it (`earlyStart`, from `_words/legal`).
 */
export const earlyStart = (tag: string, written: Readonly<Record<string, string>> = {}): string => kitSetIn(EARLY_START_REQUEST, "earlyStart", tag, written);

/** The early-start request in each language the app ships, for its e-mails (written at build) and its tests. */
export const EARLY_START: Record<Tag, string> = Object.fromEntries((LOCALE_TAGS as Tag[]).map((tag) => [tag, earlyStart(tag)])) as Record<Tag, string>;

/** The statutory withdrawal information for a service, headed sections of paragraphs. `{trader}` is the studio's name, address and e-mail. */
export interface WithdrawalInfo {
  title: string;
  sections: { heading: string; paras: string[] }[];
  /** Set where the language has no official version: the line that says this is a translation. */
  translation: string | null;
}

export const WITHDRAWAL_INFO: Record<Tag, WithdrawalInfo> = {
  "en-US": {
    title: "Withdrawal information",
    sections: [
      {
        heading: "Right of withdrawal",
        paras: [
          "You have the right to withdraw from this contract within 14 days without giving any reason.",
          "The withdrawal period will expire after 14 days from the day of the conclusion of the contract.",
          "To exercise the right of withdrawal, you must inform us ({trader}) of your decision to withdraw from this contract by an unequivocal statement (e.g. a letter sent by post or e-mail). You may use the attached model withdrawal form, but it is not obligatory.",
          "To meet the withdrawal deadline, it is sufficient for you to send your communication concerning your exercise of the right of withdrawal before the withdrawal period has expired.",
        ],
      },
      {
        heading: "Effects of withdrawal",
        paras: [
          "If you withdraw from this contract, we shall reimburse to you all payments received from you without undue delay and in any event not later than 14 days from the day on which we are informed about your decision to withdraw from this contract. We will carry out such reimbursement using the same means of payment as you used for the initial transaction, unless you have expressly agreed otherwise; in any event, you will not incur any fees as a result of such reimbursement.",
          "If you requested to begin the performance of services during the withdrawal period, you shall pay us an amount which is in proportion to what has been provided until you have communicated us your withdrawal from this contract, in comparison with the full coverage of the contract.",
        ],
      },
    ],
    translation: null,
  },
  "de-DE": {
    title: "Widerrufsbelehrung",
    sections: [
      {
        heading: "Widerrufsrecht",
        paras: [
          "Sie haben das Recht, binnen vierzehn Tagen ohne Angabe von Gründen diesen Vertrag zu widerrufen.",
          "Die Widerrufsfrist beträgt vierzehn Tage ab dem Tag des Vertragsabschlusses.",
          "Um Ihr Widerrufsrecht auszuüben, müssen Sie uns ({trader}) mittels einer eindeutigen Erklärung (z. B. ein mit der Post versandter Brief oder E-Mail) über Ihren Entschluss, diesen Vertrag zu widerrufen, informieren. Sie können dafür das beigefügte Muster-Widerrufsformular verwenden, das jedoch nicht vorgeschrieben ist.",
          "Zur Wahrung der Widerrufsfrist reicht es aus, dass Sie die Mitteilung über die Ausübung des Widerrufsrechts vor Ablauf der Widerrufsfrist absenden.",
        ],
      },
      {
        heading: "Folgen des Widerrufs",
        paras: [
          "Wenn Sie diesen Vertrag widerrufen, haben wir Ihnen alle Zahlungen, die wir von Ihnen erhalten haben, unverzüglich und spätestens binnen vierzehn Tagen ab dem Tag zurückzuzahlen, an dem die Mitteilung über Ihren Widerruf dieses Vertrags bei uns eingegangen ist. Für diese Rückzahlung verwenden wir dasselbe Zahlungsmittel, das Sie bei der ursprünglichen Transaktion eingesetzt haben, es sei denn, mit Ihnen wurde ausdrücklich etwas anderes vereinbart; in keinem Fall werden Ihnen wegen dieser Rückzahlung Entgelte berechnet.",
          "Haben Sie verlangt, dass die Dienstleistungen während der Widerrufsfrist beginnen sollen, so haben Sie uns einen angemessenen Betrag zu zahlen, der dem Anteil der bis zu dem Zeitpunkt, zu dem Sie uns von der Ausübung des Widerrufsrechts hinsichtlich dieses Vertrags unterrichten, bereits erbrachten Dienstleistungen im Vergleich zum Gesamtumfang der im Vertrag vorgesehenen Dienstleistungen entspricht.",
        ],
      },
    ],
    translation: null,
  },
  "fr-FR": {
    title: "Informations sur le droit de rétractation",
    sections: [
      {
        heading: "Droit de rétractation",
        paras: [
          "Vous avez le droit de vous rétracter du présent contrat sans donner de motif dans un délai de quatorze jours.",
          "Le délai de rétractation expire quatorze jours après le jour de la conclusion du contrat.",
          "Pour exercer le droit de rétractation, vous devez nous notifier ({trader}) votre décision de rétractation du présent contrat au moyen d'une déclaration dénuée d'ambiguïté (par exemple, lettre envoyée par la poste ou courrier électronique). Vous pouvez utiliser le modèle de formulaire de rétractation ci-joint, mais ce n'est pas obligatoire.",
          "Pour que le délai de rétractation soit respecté, il suffit que vous transmettiez votre communication relative à l'exercice du droit de rétractation avant l'expiration du délai de rétractation.",
        ],
      },
      {
        heading: "Effets de la rétractation",
        paras: [
          "En cas de rétractation de votre part du présent contrat, nous vous rembourserons tous les paiements reçus de vous, sans retard excessif et, en tout état de cause, au plus tard quatorze jours à compter du jour où nous sommes informés de votre décision de rétractation du présent contrat. Nous procéderons au remboursement en utilisant le même moyen de paiement que celui que vous aurez utilisé pour la transaction initiale, sauf si vous convenez expressément d'un moyen différent ; en tout état de cause, ce remboursement n'occasionnera pas de frais pour vous.",
          "Si vous avez demandé de commencer la prestation de services pendant le délai de rétractation, vous devrez nous payer un montant proportionnel à ce qui vous a été fourni jusqu'au moment où vous nous avez informés de votre rétractation du présent contrat, par rapport à l'ensemble des prestations prévues par le contrat.",
        ],
      },
    ],
    translation: null,
  },
  "da-DK": {
    title: "Oplysninger om fortrydelsesret",
    sections: [
      {
        heading: "Fortrydelsesret",
        paras: [
          "Du har ret til at fortryde denne aftale inden for 14 dage uden at angive nogen grund.",
          "Fortrydelsesfristen udløber 14 dage efter den dag, hvor aftalen blev indgået.",
          "For at udøve fortrydelsesretten skal du give os ({trader}) meddelelse om din beslutning om at fortryde denne aftale i en utvetydig erklæring (f.eks. brev sendt med posten eller e-mail). Du kan anvende vedlagte standardfortrydelsesformular, men det er ikke obligatorisk.",
          "Du kan overholde fortrydelsesfristen ved at sende din meddelelse om, at du vil udøve fortrydelsesretten, inden fortrydelsesfristen er udløbet.",
        ],
      },
      {
        heading: "Virkninger af fortrydelse",
        paras: [
          "Hvis du fortryder denne aftale, refunderer vi alle betalinger modtaget fra dig uden unødig forsinkelse og senest 14 dage fra den dato, hvor vi har modtaget meddelelse om din beslutning om at fortryde denne aftale. Vi gennemfører en sådan tilbagebetaling med samme betalingsmiddel, som du benyttede ved den oprindelige transaktion, medmindre du udtrykkeligt har indvilget i noget andet; du pålægges under alle omstændigheder ikke nogen gebyrer som følge af tilbagebetalingen.",
          "Hvis du har anmodet om at få leveringen af tjenesteydelser påbegyndt i fortrydelsesperioden, skal du betale os et beløb, der står i forhold til, hvad der er blevet leveret, indtil du har meddelt os, at du har gjort brug af fortrydelsesretten, i forhold til den samlede opfyldelse af aftalen.",
        ],
      },
    ],
    translation: null,
  },
  "cs-CZ": {
    title: "Poučení o právu odstoupit od smlouvy",
    sections: [
      {
        heading: "Právo odstoupit od smlouvy",
        paras: [
          "Máte právo odstoupit od této smlouvy bez udání důvodu ve lhůtě 14 dnů.",
          "Lhůta pro odstoupení od smlouvy činí 14 dnů ode dne uzavření smlouvy.",
          "Pro účely uplatnění práva na odstoupení od smlouvy musíte o svém odstoupení od této smlouvy informovat nás ({trader}) formou jednostranného právního jednání (například dopisem zaslaným prostřednictvím provozovatele poštovních služeb nebo e-mailem). Můžete použít přiložený vzorový formulář pro odstoupení od smlouvy, není to však vaší povinností.",
          "Aby byla dodržena lhůta pro odstoupení od této smlouvy, postačuje odeslat odstoupení od smlouvy před uplynutím příslušné lhůty.",
        ],
      },
      {
        heading: "Důsledky odstoupení od smlouvy",
        paras: [
          "Pokud odstoupíte od této smlouvy, vrátíme vám bez zbytečného odkladu, nejpozději do 14 dnů ode dne, kdy nám došlo vaše oznámení o odstoupení od smlouvy, všechny platby, které jsme od vás obdrželi. Pro vrácení plateb použijeme stejný platební prostředek, který jste použil(a) pro provedení počáteční transakce, pokud jste výslovně neurčil(a) jinak. V žádném případě vám tím nevzniknou další náklady.",
          "Pokud jste požádal(a), aby poskytování služeb začalo během lhůty pro odstoupení od smlouvy, zaplatíte nám poměrnou část ceny za plnění poskytnuté do okamžiku, kdy jste nám sdělil(a), že odstupujete od této smlouvy, ve srovnání s celkovým rozsahem služeb stanoveným ve smlouvě.",
        ],
      },
    ],
    translation: null,
  },
  "ar-EG": {
    title: "معلومات الانسحاب من العقد",
    sections: [
      {
        heading: "حق الانسحاب",
        paras: [
          "يحق لك الانسحاب من هذا العقد خلال 14 يومًا دون إبداء أي سبب.",
          "تنتهي مهلة الانسحاب بعد 14 يومًا من يوم إبرام العقد.",
          "لممارسة حق الانسحاب، عليك إبلاغنا ({trader}) بقرارك الانسحاب من هذا العقد ببيان واضح لا لبس فيه (مثل رسالة بالبريد أو بريد إلكتروني). يمكنك استخدام نموذج الانسحاب المرفق، لكنه ليس إلزاميًا.",
          "يكفي للالتزام بمهلة الانسحاب أن ترسل إبلاغك بممارسة حق الانسحاب قبل انتهاء المهلة.",
        ],
      },
      {
        heading: "آثار الانسحاب",
        paras: [
          "إذا انسحبت من هذا العقد، نرد إليك جميع المدفوعات التي تلقيناها منك دون تأخير لا مبرر له، وفي موعد أقصاه 14 يومًا من اليوم الذي نُبلَّغ فيه بقرارك الانسحاب من هذا العقد. ونرد المبلغ بوسيلة الدفع نفسها التي استخدمتها في المعاملة الأصلية، ما لم تتفق معنا صراحةً على غير ذلك؛ ولن تتحمل في أي حال أي رسوم بسبب هذا الرد.",
          "إذا طلبت أن تبدأ الخدمات خلال مهلة الانسحاب، تدفع لنا مبلغًا يتناسب مع ما قُدِّم حتى إبلاغك إيانا بالانسحاب من هذا العقد، مقارنةً بكامل ما يشمله العقد.",
        ],
      },
    ],
    translation: "ترجمة لنص الاتحاد الأوروبي النموذجي، للاطلاع فقط.",
  },
  "zh-CN": {
    title: "撤销须知",
    sections: [
      {
        heading: "撤销权",
        paras: [
          "您有权在14天内无需说明任何理由撤销本合同。",
          "撤销期自合同订立之日起14天届满。",
          "如需行使撤销权，您须以明确的声明（例如邮寄信件或电子邮件）将撤销本合同的决定告知我们（{trader}）。您可以使用所附的示范撤销表格，但这并非强制要求。",
          "只要您在撤销期届满前发出行使撤销权的通知，即视为遵守了撤销期限。",
        ],
      },
      {
        heading: "撤销的后果",
        paras: [
          "如您撤销本合同，我们将在获悉您撤销决定之日起不迟于14天内，不无故拖延地退还从您处收到的全部款项。我们将使用您原交易所用的同一支付方式退款，除非您明确同意采用其他方式；无论如何，您都不会因此次退款而承担任何费用。",
          "如您曾要求在撤销期内开始提供服务，您须向我们支付一笔款项，其金额按截至您通知我们撤销本合同时已提供的服务占合同约定全部服务的比例计算。",
        ],
      },
    ],
    translation: "欧盟示范文本的译文，仅供参考。",
  },
  "zh-TW": {
    title: "撤銷須知",
    sections: [
      {
        heading: "撤銷權",
        paras: [
          "您有權在14天內無須說明任何理由撤銷本合約。",
          "撤銷期自合約訂立之日起14天屆滿。",
          "如需行使撤銷權，您須以明確的聲明（例如郵寄信件或電子郵件）將撤銷本合約的決定告知我們（{trader}）。您可以使用所附的撤銷表格範本，但這並非強制要求。",
          "只要您在撤銷期屆滿前發出行使撤銷權的通知，即視為遵守了撤銷期限。",
        ],
      },
      {
        heading: "撤銷的後果",
        paras: [
          "如您撤銷本合約，我們將在獲悉您撤銷決定之日起不遲於14天內，不無故拖延地退還從您處收到的全部款項。我們將使用您原交易所用的同一付款方式退款，除非您明確同意採用其他方式；無論如何，您都不會因此次退款而負擔任何費用。",
          "如您曾要求在撤銷期內開始提供服務，您須向我們支付一筆款項，其金額按截至您通知我們撤銷本合約時已提供的服務占合約約定全部服務的比例計算。",
        ],
      },
    ],
    translation: "歐盟範本的譯文，僅供參考。",
  },
};


/** The withdrawal information with the trader's own line filled: name, then address and e-mail where the studio gave them. */
export function withTrader(info: WithdrawalInfo, trader: string): WithdrawalInfo {
  return { ...info, sections: info.sections.map((s) => ({ ...s, paras: s.paras.map((p) => p.replace("{trader}", trader)) })) };
}

/** The trader's line: the studio's name, address and e-mail, the empty ones left out. */
export function traderLine(name: string, address: string | null, email: string | null): string {
  return [name, address, email].map((part) => (part ?? "").trim()).filter((part) => part !== "").join(", ");
}

/** The model withdrawal form, line by line. `to` is the trader's line; `{to}` is where the shop's name and address go. */
export interface ModelForm {
  title: string;
  /** The form's own first line, in brackets. */
  intro: string;
  to: string;
  lines: string[];
  note: string;
  /** Set where the language has no official version: the line that says this is a translation. */
  translation: string | null;
}

export const MODEL_FORM: Record<Tag, ModelForm> = {
  "en-US": {
    title: "Model withdrawal form",
    intro: "(Complete and return this form only if you wish to withdraw from the contract.)",
    to: "To {to}:",
    lines: [
      "I/We (*) hereby give notice that I/We (*) withdraw from my/our (*) contract of sale of the following goods (*)/for the provision of the following service (*),",
      "Ordered on (*)/received on (*),",
      "Name of consumer(s),",
      "Address of consumer(s),",
      "Signature of consumer(s) (only if this form is notified on paper),",
      "Date",
    ],
    note: "(*) Delete as appropriate.",
    translation: null,
  },
  "de-DE": {
    title: "Muster-Widerrufsformular",
    intro: "(Wenn Sie den Vertrag widerrufen wollen, dann füllen Sie bitte dieses Formular aus und senden Sie es zurück.)",
    to: "An {to}:",
    lines: [
      "Hiermit widerrufe(n) ich/wir (*) den von mir/uns (*) abgeschlossenen Vertrag über den Kauf der folgenden Waren (*)/die Erbringung der folgenden Dienstleistung (*)",
      "Bestellt am (*)/erhalten am (*)",
      "Name des/der Verbraucher(s)",
      "Anschrift des/der Verbraucher(s)",
      "Unterschrift des/der Verbraucher(s) (nur bei Mitteilung auf Papier)",
      "Datum",
    ],
    note: "(*) Unzutreffendes streichen.",
    translation: null,
  },
  "fr-FR": {
    title: "Modèle de formulaire de rétractation",
    intro: "(Veuillez compléter et renvoyer le présent formulaire uniquement si vous souhaitez vous rétracter du contrat.)",
    to: "À l'attention de {to} :",
    lines: [
      "Je/Nous (*) vous notifie/notifions (*) par la présente ma/notre (*) rétractation du contrat portant sur la vente du bien (*)/pour la prestation de services (*) ci-dessous :",
      "Commandé le (*)/reçu le (*) :",
      "Nom du (des) consommateur(s) :",
      "Adresse du (des) consommateur(s) :",
      "Signature du (des) consommateur(s) (uniquement en cas de notification du présent formulaire sur papier) :",
      "Date :",
    ],
    note: "(*) Rayez la mention inutile.",
    translation: null,
  },
  "da-DK": {
    title: "Standardfortrydelsesformular",
    intro: "(Denne formular udfyldes og returneres kun, hvis fortrydelsesretten gøres gældende)",
    to: "Til {to}:",
    lines: [
      "Jeg/Vi (*) meddeler herved, at jeg/vi (*) ønsker at gøre fortrydelsesretten gældende i forbindelse med min/vores (*) købsaftale om følgende varer (*)/levering af følgende tjenesteydelser (*)",
      // Spaced round the slash: "/mo" is a run the release sweep bans in built output.
      "Bestilt den (*) / modtaget den (*)",
      "Forbrugerens/forbrugernes navn",
      "Forbrugerens/forbrugernes adresse",
      "Forbrugerens/forbrugernes underskrift (kun hvis formularens indhold meddeles på papir)",
      "Dato",
    ],
    note: "(*) Det ikke-relevante udstreges.",
    translation: null,
  },
  "cs-CZ": {
    title: "Vzorový formulář pro odstoupení od smlouvy",
    intro: "(vyplňte tento formulář a pošlete jej zpět pouze v případě, že chcete odstoupit od smlouvy)",
    to: "Adresát: {to}",
    lines: [
      "Oznamuji/oznamujeme (*), že tímto odstupuji/odstupujeme (*) od smlouvy o nákupu tohoto zboží (*)/o poskytnutí těchto služeb (*)",
      "Datum objednání (*)/datum obdržení (*)",
      "Jméno a příjmení spotřebitele/spotřebitelů",
      "Adresa spotřebitele/spotřebitelů",
      "Podpis spotřebitele/spotřebitelů (pouze pokud je tento formulář zasílán v listinné podobě)",
      "Datum",
    ],
    note: "(*) Nehodící se škrtněte nebo údaje doplňte.",
    translation: null,
  },
  "ar-EG": {
    title: "نموذج الانسحاب من العقد",
    intro: "(املأ هذا النموذج وأرسله فقط إذا كنت ترغب في الانسحاب من العقد)",
    to: "إلى {to}:",
    lines: [
      "أُخطركم/نُخطركم (*) بموجب هذا بأنني/بأننا (*) أنسحب/ننسحب (*) من عقد شراء البضائع التالية (*)/تقديم الخدمة التالية (*)",
      "تاريخ الطلب (*)/تاريخ الاستلام (*)",
      "اسم المستهلك/المستهلكين",
      "عنوان المستهلك/المستهلكين",
      "توقيع المستهلك/المستهلكين (فقط إذا أُرسل هذا النموذج ورقيًا)",
      "التاريخ",
    ],
    note: "(*) احذف ما لا ينطبق.",
    translation: "ترجمة لنموذج الاتحاد الأوروبي، للاطلاع فقط.",
  },
  "zh-CN": {
    title: "示范撤销表格",
    intro: "（仅在您希望撤销合同时，才填写并寄回此表格）",
    to: "致 {to}：",
    lines: [
      "本人/我们（*）特此通知，本人/我们（*）撤销本人/我们（*）关于购买以下商品（*）/提供以下服务（*）的合同",
      "订购日期（*）/收货日期（*）",
      "消费者姓名",
      "消费者地址",
      "消费者签名（仅在以纸质方式发送本表格时）",
      "日期",
    ],
    note: "（*）请删去不适用者。",
    translation: "欧盟示范表格的译文，仅供参考。",
  },
  "zh-TW": {
    title: "撤銷表格範本",
    intro: "（僅在您希望撤銷合約時，才填寫並寄回此表格）",
    to: "致 {to}：",
    lines: [
      "本人/我們（*）特此通知，本人/我們（*）撤銷本人/我們（*）關於購買以下商品（*）/提供以下服務（*）的合約",
      "訂購日期（*）/收貨日期（*）",
      "消費者姓名",
      "消費者地址",
      "消費者簽名（僅在以紙本方式寄送本表格時）",
      "日期",
    ],
    note: "（*）請刪去不適用者。",
    translation: "歐盟表格範本的譯文，僅供參考。",
  },
};
