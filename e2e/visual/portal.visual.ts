/**
 * THE CLIENT PORTAL'S CLIENTS' SIDE, DRAWN IN A REAL BROWSER: A SCREENSHOT AND AXE PER STATE.
 *
 * Why this exists. `npm run e2e` already walks every client page on a real
 * Adminium and sweeps it with axe, but it keeps no picture to compare with,
 * and it does not run in CI. The skin seam that follows renames the app's
 * tokens onto the kit's names and moves every type, radius and weight literal
 * onto tokens, one for one; this run is how that change proves it moved
 * nothing. Every state below is screenshotted against a Linux baseline and
 * swept by axe with `color-contrast` and `target-size` ON. A change meant to
 * show updates the baselines in the same commit and says so in
 * `DECLARED-DIFFS.md`.
 *
 * What it drives. The demo build (`npm run build:demo`), served as the website
 * frames it (`serve.mjs`), with no Adminium anywhere: the demo studio lives in
 * the page (`src/demo/`). The demo reads its persona, screen, language and
 * theme from the address as it starts (`src/main.tsx`), so the look is set
 * before the first paint. A state is then reached through the demo's own
 * handles (`window.__portal.card`: the card's `go` and its shortcuts, the
 * code `src/demoBridge.ts` runs for the card's messages), or by pressing what
 * a client presses, found by role and by the page's own words
 * (`window.__portal.t`). The pay page's passing steps (taking, checking, did
 * not finish, ran out, the bank confirming) and the rehearsal band are set on
 * the pay store the screen reads, as the pay return would set them.
 *
 * Determinism. The demo keeps its own clock (Tue 28 Jul 2026, 10:00 in New
 * York, `src/lib/clock.ts`); the browser's `Date` is pinned to the same
 * moment and its random numbers are seeded. Fonts are waited for, motion is
 * reduced, animations and the caret are off, toasts are waited out, the
 * pointer is moved off whatever it pressed. Each test is a fresh browser
 * context, so a fresh studio.
 *
 * ─── THE STATE TABLE ───────────────────────────────────────────────────────
 *
 * Every state at 1280 light in en-US (`BASE`), and the busiest again in a
 * chosen mix of dark, Arabic (ar-EG, right to left) and 390: sign-in, Home,
 * the proposal's sign step, the invoice with Pay now. German shots at 390 are
 * the presses that matter in law (V24): the proposal's "Annehmen und
 * unterschreiben" and the invoice's "{amount} jetzt bezahlen".
 *
 * The page's legal part today (0.2.8): none. No legal band, no legal page, no
 * privacy line on the enquiry form, no "Cancel a contract".
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

type Theme = "light" | "dark";
type Lang = "en-US" | "ar-EG" | "de-DE";
interface Look {
  theme: Theme;
  width: 390 | 1280;
  lang: Lang;
}

const HEIGHT = { 390: 844, 1280: 900 } as const;
const look = (theme: Theme, width: 390 | 1280, lang: Lang = "en-US"): Look => ({ theme, width, lang });

const BASE = look("light", 1280);
const DARK = look("dark", 1280);
const PHONE = look("light", 390);
const PHONE_AR = look("light", 390, "ar-EG");
const PHONE_DARK = look("dark", 390);
const PHONE_DE = look("light", 390, "de-DE");

// ── the demo ────────────────────────────────────────────────────────────────

/** The demo's own "now" (`src/lib/clock.ts` `DEMO_START`): Tue 28 Jul 2026, 10:00 in New York. */
const DEMO_START = Date.parse("2026-07-28T14:00:00Z");

type PayFlow = "idle" | "taking" | "checking" | "failed" | "expired" | "confirming";

/** The page's handles, as `src/main.tsx` puts them on the window (the demo build only). */
interface Portal {
  card: { go(screen: string): void; play(id: string): Promise<void> };
  openRow(view: "proposal" | "project" | "invoice" | "review", key: string): Promise<void>;
  t(key: string, vars?: Record<string, string | number>): string;
  ui: { getState(): { view: string; selected: Record<string, unknown> } };
  pay: {
    getState(): { online: Record<string, unknown> | null; flow: Record<string, PayFlow> };
    setState(next: Record<string, unknown>): void;
  };
}

/** Random numbers drawn the same on every run. */
function seedRandom(): void {
  let s = 0x2f6e2b1;
  const next = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  Math.random = next;
  crypto.getRandomValues = (<T extends ArrayBufferView | null>(array: T): T => {
    if (array !== null) {
      const bytes = new Uint8Array(array.buffer, array.byteOffset, array.byteLength);
      for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(next() * 256);
    }
    return array;
  }) as typeof crypto.getRandomValues;
  let n = 0;
  crypto.randomUUID = () => {
    n += 1;
    return `00000000-0000-4000-8000-${n.toString(16).padStart(12, "0")}` as `${string}-${string}-${string}-${string}-${string}`;
  };
}

/** A fresh studio in a look, opened on a client screen as the address asks. */
async function open(page: Page, l: Look, view: string, extra: Record<string, string> = {}): Promise<void> {
  await page.setViewportSize({ width: l.width, height: HEIGHT[l.width] });
  await page.emulateMedia({ colorScheme: l.theme, reducedMotion: "reduce" });
  await page.clock.setFixedTime(DEMO_START);
  await page.addInitScript(seedRandom);
  const q = new URLSearchParams({ persona: "client", view, lang: l.lang, theme: l.theme, ...extra });
  await page.goto(`./?${q.toString()}`);
  await page.waitForFunction(() => (window as unknown as { __portal?: unknown }).__portal !== undefined);
  await expect(page.locator("main").first()).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", l.lang);
  await expect(page.locator("html")).toHaveAttribute("dir", l.lang === "ar-EG" ? "rtl" : "ltr");
}

/** One of the card's screens, as the card opens it (its sample row chosen). */
async function go(page: Page, screen: string): Promise<void> {
  await page.evaluate((s) => (window as unknown as { __portal: Portal }).__portal.card.go(s), screen);
}

/** A sample row opened as its own client sees it: a proposal still out (QUO-S1142), the first file waiting on the client on PRJ-S01. */
async function row(page: Page, view: "proposal" | "review", key: string): Promise<void> {
  await page.evaluate(({ view, key }) => (window as unknown as { __portal: Portal }).__portal.openRow(view, key), { view, key });
}

/** One of the card's shortcuts, as the card plays it. */
async function play(page: Page, id: string): Promise<void> {
  await page.evaluate((s) => (window as unknown as { __portal: Portal }).__portal.card.play(s), id);
}

/** The page's own words for a key, in its language, `{name}`s filled. */
async function say(page: Page, key: string, vars: Record<string, string | number> = {}): Promise<string> {
  return page.evaluate(({ key, vars }) => (window as unknown as { __portal: Portal }).__portal.t(key, vars), { key, vars });
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** A button pressed by its name (or the start of it), as a client finds it. */
async function press(page: Page, key: string, vars: Record<string, string | number> = {}, role: "button" | "link" = "button"): Promise<void> {
  const words = await say(page, key, vars);
  const button = page.getByRole(role, { name: new RegExp(`^${escape(words)}`) }).first();
  await expect(button).toBeEnabled({ timeout: 10_000 });
  await button.click();
}

/** A button whose words carry a value (an amount), found by the words around it. */
async function pressAround(page: Page, key: string, slot: string): Promise<void> {
  const [before, after] = (await say(page, key, { [slot]: "\u0001" })).split("\u0001");
  const button = page.getByRole("button", { name: new RegExp(`^${escape(before ?? "")}.+${escape(after ?? "")}$`) }).first();
  await expect(button).toBeEnabled({ timeout: 10_000 });
  await button.click();
}

/** A heading in the page's words (the start of it, for one with a value after). */
async function heading(page: Page, key: string, vars: Record<string, string | number> = {}): Promise<void> {
  await expect(page.getByRole("heading", { name: new RegExp(escape(await say(page, key, vars))) }).first()).toBeVisible();
}

/** The open invoice's pay step, as the pay return would set it. */
async function payFlow(page: Page, flow: PayFlow): Promise<void> {
  await page.evaluate((flow) => {
    const p = (window as unknown as { __portal: Portal }).__portal;
    const id = String(p.ui.getState().selected["invoice"]);
    p.pay.setState({ flow: { ...p.pay.getState().flow, [id]: flow } });
  }, flow);
}

const TOAST = '[role="status"][aria-live="polite"] > *';

/** Everything drawn and still: no toast passing, nothing loading, fonts in, then placed and two frames painted. */
async function still(page: Page, place: "top" | "here" | "bottom" | string): Promise<void> {
  await page.mouse.move(0, 0);
  await page.waitForTimeout(300);
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0, { timeout: 10_000 });
  await page.waitForLoadState("networkidle");
  await page.evaluate(
    async ({ place }) => {
      await document.fonts.ready;
      if (place === "top") window.scrollTo(0, 0);
      else if (place === "bottom") window.scrollTo(0, document.body.scrollHeight);
      else if (place !== "here") document.querySelector(place)?.scrollIntoView({ block: "center", inline: "nearest" });
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    },
    { place },
  );
}

// ── the moves ───────────────────────────────────────────────────────────────

/** Amara's address typed and sent: "Check your email" with the code boxes. */
async function checkEmail(page: Page): Promise<void> {
  await play(page, "amara");
  await press(page, "client.find.send");
  await heading(page, "client.find.checkTitle");
}

/** The proposal's sign step: "Accept proposal" pressed, the name typed, the terms ticked. */
async function signStep(page: Page, filled: boolean): Promise<void> {
  await row(page, "proposal", "QUO-S1142");
  await press(page, "client.proposal.accept");
  const name = page.getByLabel(await say(page, "client.proposal.fullName"));
  await expect(name).toBeVisible();
  if (!filled) return;
  await name.fill("Amara Okafor");
  await page.getByRole("checkbox").first().check();
}

// ── the table ───────────────────────────────────────────────────────────────

interface State {
  name: string;
  view: string;
  /** Where the shot is taken from: the top, as left, or centred on a selector. */
  at?: "top" | "here" | string;
  /** The whole page, not the window. */
  full?: boolean;
  looks?: Look[];
  /** Only these looks (the state has no 1280 light shot). */
  only?: Look[];
  reach?: (page: Page) => Promise<void>;
  /** Parts drawn from the page's own timers, masked. */
  mask?: string[];
  /** More of the demo's address switches: `eu: "on"` (the studio sells to consumers in the EU), `page` (a legal page). */
  extra?: Record<string, string>;
}

const STATES: State[] = [
  // Before sign-in
  { name: "find", view: "find", looks: [DARK, PHONE, PHONE_AR, PHONE_DARK] },
  { name: "find-empty", view: "find", reach: async (p) => press(p, "client.find.send") },
  { name: "find-check", view: "find", looks: [PHONE, PHONE_AR], reach: checkEmail },
  { name: "find-unknown", view: "find", reach: async (p) => { await play(p, "unknown-address"); await heading(p, "client.find.checkTitle"); } },
  { name: "link", view: "home", looks: [PHONE], reach: async (p) => { await play(p, "open-link"); } },
  { name: "expired", view: "expired", looks: [PHONE_AR] },
  { name: "notavailable", view: "notavailable", looks: [PHONE] },
  { name: "notfound", view: "notfound", looks: [PHONE_AR] },

  // The enquiry form
  { name: "enquire", view: "enquire", full: true, looks: [DARK, PHONE, PHONE_AR] },
  { name: "enquire-errors", view: "enquire", reach: async (p) => press(p, "enquire.send", { studio: "Outline" }) },

  // Handover
  { name: "handover", view: "home", full: true, looks: [PHONE, PHONE_AR], reach: async (p) => { await go(p, "cwrap"); await heading(p, "client.home.handover").catch(() => undefined); } },
  { name: "handover-stopped", view: "handover" },

  // Home
  { name: "home", view: "home", full: true, looks: [DARK, PHONE, PHONE_AR, PHONE_DARK] },
  { name: "language-menu", view: "home", at: "here", looks: [PHONE_AR], reach: async (p) => { await press(p, "portal.language"); await expect(p.getByRole("menu")).toBeVisible(); } },

  // Proposal
  { name: "proposal", view: "home", full: true, looks: [DARK, PHONE, PHONE_AR], reach: async (p) => row(p, "proposal", "QUO-S1142") },
  { name: "proposal-accepted", view: "home", reach: async (p) => go(p, "cproposal") },
  { name: "proposal-sign", view: "home", at: "here", looks: [DARK, PHONE, PHONE_AR, PHONE_DE], reach: async (p) => signStep(p, true) },
  { name: "proposal-sign-empty", view: "home", at: "here", reach: async (p) => signStep(p, false) },
  { name: "proposal-terms", view: "home", at: "here", looks: [PHONE], reach: async (p) => { await signStep(p, false); await press(p, "client.proposal.readTerms"); await expect(p.getByRole("dialog")).toBeVisible(); } },
  { name: "proposal-decline", view: "home", at: "here", looks: [PHONE_AR], reach: async (p) => { await row(p, "proposal", "QUO-S1142"); await press(p, "client.proposal.declineOpen"); await expect(p.getByText(await say(p, "client.proposal.declineTitle")).first()).toBeVisible(); } },
  { name: "proposal-signed", view: "home", at: "top", looks: [PHONE], reach: async (p) => { await signStep(p, true); await press(p, "client.proposal.acceptSign"); await expect(p.getByText(await say(p, "client.proposal.signedToast"))).toBeVisible(); await expect(p.locator(TOAST)).toHaveCount(0, { timeout: 15_000 }); } },
  { name: "proposal-stale", view: "home", looks: [PHONE], reach: async (p) => { await go(p, "cproposal"); await play(p, "out-of-date"); await expect(p.getByRole("button", { name: await say(p, "client.proposal.askPrice") })).toBeVisible(); } },

  // Project and review
  { name: "project", view: "home", full: true, looks: [DARK, PHONE_AR], reach: async (p) => go(p, "cproject") },
  { name: "project-paused", view: "home", reach: async (p) => { await go(p, "cproject"); await play(p, "paused-work"); await expect(p.getByText(await say(p, "client.project.paused")).first()).toBeVisible(); } },
  { name: "review", view: "home", full: true, looks: [PHONE, PHONE_AR], reach: async (p) => { await row(p, "review", "PRJ-S01"); await expect(p.getByRole("button", { name: await say(p, "client.review.approve") })).toBeVisible(); } },
  { name: "review-changes", view: "home", at: "here", reach: async (p) => { await row(p, "review", "PRJ-S01"); await press(p, "client.review.requestChanges"); await expect(p.getByLabel(await say(p, "client.review.whatChange"))).toBeVisible(); } },

  // Invoice
  { name: "invoice", view: "home", full: true, looks: [DARK, PHONE, PHONE_AR, PHONE_DARK, PHONE_DE], reach: async (p) => { await go(p, "cinvoice"); await heading(p, "client.invoice.paymentsSoFar").catch(() => undefined); } },
  { name: "invoice-taking", view: "home", reach: async (p) => { await go(p, "cinvoice"); await payFlow(p, "taking"); } },
  { name: "invoice-checking", view: "home", reach: async (p) => { await go(p, "cinvoice"); await payFlow(p, "checking"); } },
  { name: "invoice-failed", view: "home", looks: [PHONE_AR], reach: async (p) => { await go(p, "cinvoice"); await payFlow(p, "failed"); await expect(p.getByText(await say(p, "client.invoice.failTitle"))).toBeVisible(); } },
  { name: "invoice-expired", view: "home", reach: async (p) => { await go(p, "cinvoice"); await payFlow(p, "expired"); await expect(p.getByText(await say(p, "client.invoice.expiredTitle"))).toBeVisible(); } },
  { name: "invoice-confirming", view: "home", reach: async (p) => { await go(p, "cinvoice"); await payFlow(p, "confirming"); await expect(p.getByText(await say(p, "client.invoice.bankTitle"))).toBeVisible(); } },
  {
    name: "invoice-rehearsal",
    view: "home",
    looks: [PHONE],
    reach: async (p) => {
      await go(p, "cinvoice");
      await p.evaluate(() => {
        const pay = (window as unknown as { __portal: Portal }).__portal.pay;
        pay.setState({ online: { ...(pay.getState().online ?? {}), test: true } });
      });
      await expect(p.getByText(await say(p, "client.invoice.testBand"))).toBeVisible();
    },
  },
  { name: "invoice-paid", view: "home", looks: [PHONE], reach: async (p) => { await go(p, "cinvoice"); await pressAround(p, "client.invoice.payNow", "amount"); await expect(p.getByText(await say(p, "client.invoice.paidOnline")).first()).toBeVisible({ timeout: 15_000 }); await expect(p.locator(TOAST)).toHaveCount(0, { timeout: 15_000 }); } },
  { name: "invoice-settled", view: "home", looks: [PHONE_AR], reach: async (p) => { await go(p, "cinvoice"); await play(p, "already-paid"); await expect(p.getByText(await say(p, "client.invoice.seeReceipt")).first()).toBeVisible(); } },
  { name: "receipt", view: "home", at: "here", looks: [PHONE], reach: async (p) => { await go(p, "cinvoice"); await play(p, "already-paid"); await press(p, "client.invoice.seeReceipt"); await expect(p.getByRole("dialog")).toBeVisible(); } },

  // The legal parts (LW): the pages the studio wrote, and while it sells to consumers in the EU the withdrawal
  // information, "Cancel a contract" and the early-start tick at the accept step.
  { name: "legal-notice", view: "legal", full: true, looks: [DARK, PHONE_AR], extra: { page: "legal-notice" } },
  { name: "privacy", view: "legal", full: true, extra: { page: "privacy" } },
  { name: "withdrawal", view: "legal", full: true, looks: [PHONE_DE, PHONE_AR], extra: { page: "withdrawal", eu: "on" } },
  { name: "cancel", view: "cancel", looks: [PHONE, PHONE_DE], extra: { eu: "on" } },
  { name: "cancel-errors", view: "cancel", extra: { eu: "on" }, reach: async (p) => press(p, "client.cancel.next") },
  {
    name: "cancel-check",
    view: "cancel",
    looks: [PHONE_AR],
    extra: { eu: "on" },
    reach: async (p) => {
      await p.getByLabel(await say(p, "client.cancel.name")).fill("Amara Okafor");
      await p.getByLabel(await say(p, "client.cancel.ref")).fill("1142");
      await p.getByLabel(await say(p, "client.cancel.email")).fill("amara@hearthandloaf.example");
      await press(p, "client.cancel.next");
      await heading(p, "client.cancel.checkTitle");
    },
  },
  { name: "home-eu", view: "home", at: "bottom", extra: { eu: "on" } },
  { name: "proposal-sign-eu", view: "home", at: "here", looks: [PHONE_DE], extra: { eu: "on" }, reach: async (p) => { await signStep(p, true); await p.locator('[data-legal="early-start"] input').check(); } },

  // F4: behind the surface's gate (the engine's gate module): closed, or for invited clients only.
  { name: "gated-closed", view: "home", looks: [PHONE_AR], extra: { gate: "closed" } },
  { name: "gated-invited", view: "home", extra: { gate: "not-member" } },

  // The two built-in looks (tokens only): Editorial (the family's) and Atelier (the portal's own).
  ...(["editorial", "atelier"] as const).flatMap((lk): State[] => [
    { name: `${lk}-find`, view: "find", looks: [DARK, PHONE_AR], extra: { look: lk } },
    { name: `${lk}-home`, view: "home", full: true, looks: [DARK, PHONE], extra: { look: lk } },
    { name: `${lk}-proposal-sign`, view: "home", at: "here", looks: [DARK, PHONE_DE], extra: { look: lk }, reach: async (p) => signStep(p, true) },
    { name: `${lk}-invoice`, view: "home", full: true, looks: [DARK], extra: { look: lk }, reach: async (p) => go(p, "cinvoice") },
    { name: `${lk}-withdrawal`, view: "legal", extra: { look: lk, page: "withdrawal", eu: "on" } },
  ]),

  // Statement and brief
  { name: "statement", view: "statement", full: true, looks: [DARK, PHONE_AR] },
  { name: "brief", view: "brief", looks: [PHONE] },
];

const label = (l: Look) => `${l.theme}-${l.width}-${l.lang}`;

/** What axe may report and why. Empty: every state passes the full WCAG 2.1 AA set. */
const ALLOWED: Record<string, string> = {};

for (const state of STATES) {
  const looks = state.only ?? [BASE, ...(state.looks ?? [])];
  for (const l of looks) {
    test(`${state.name} — ${label(l)}`, async ({ page }) => {
      await open(page, l, state.view, state.extra);
      await state.reach?.(page);
      await still(page, state.at ?? "top");
      const masks = (state.mask ?? []).map((m) => page.locator(m));
      await expect(page).toHaveScreenshot(`${state.name}--${label(l)}.png`, { fullPage: state.full === true, mask: masks });
      const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      const found = axe.violations.filter((v) => ALLOWED[v.id] === undefined);
      expect(found.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      expect(axe.passes.length).toBeGreaterThan(0);
    });
  }
}
