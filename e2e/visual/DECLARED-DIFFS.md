# Declared visual diffs

Every change that moves a baseline under `__screenshots__/linux/` is listed here, in the commit that moves it: which
shots, what moved and why. A shot that moves without a line here is a regression.

## A1 §1: the kit's token names, literals mapped 1:1

The customer sheets (`base`, `frame`, `primitives`, `client`, `enquire`, `sheets`, `terms`) read every font size (168),
corner (81) and weight (229) from a token whose value is the literal it replaced; the old names `--text-kicker/body/
title/hero`, `--radius-btn/field`, `--shadow-hover/pop` are renamed onto the kit's (`--text-2xs/base/2xl/3xl`,
`--radius-control`, `--shadow-md/lg`) in every sheet, the desk's too. Corners the design drew a pixel or two off a
token read it with the difference (`calc(var(--radius-control) + 1px)`), so a look's corners carry them. Faces:
`--font-sans` reads `--font-text`; `--font-display/heading/text/mono` default to the app's own two stacks. Words on a
filled tone read `--on-tone` / `--on-danger` (the literals they were). Guard: `src/styles/sheets.test.ts`.
**Moved nothing** at the run's tolerance (86/86), with two token values changed for the kit's grammar:
- Dark `--border` / `--border-strong` were `rgba(255,255,255,.07/.13)`; the kit takes hex only, so they are those
  colours measured over `--surface` (`#242429`, `#333337`). Edges on `--bg` read a shade lighter.
- `--accent-soft` (light) alpha .10 → .08, so the accent's words read 4.5:1 on its tint over `--surface-3` (4.43).

## A1 §3: O1, every control's edge at 3:1

`--border-control` `#84848f` (light) / `#8b8b96` (dark), measured ≥3:1 on `--bg`, `--surface`, `--surface-2` and
`--surface-3` (`src/styles/tokens.test.ts`). Read through `--control-edge`, which only `.portal` (the clients' frame)
sets, by `.btn`, `.input`, `.cl-digit`, `.icon-btn` and `.portal-signout`; an invalid field keeps its danger edge and
the desk keeps its own. Every shot moved at the header's two icon buttons (light or dark, the language); at the run's
0.2% tolerance 22 moved beyond that, only at those edges: find (390, 390-ar, dark-390), find-check (390, 390-ar),
expired 390-ar, enquire (1280, dark, 390, 390-ar), enquire-errors, home 390-ar, language-menu 390-ar, proposal-sign
(390, 390-ar, 390-de), project 390-ar, review (1280, 390, 390-ar), statement 390-ar, brief 390.

## A1 §2: the proposal's accept is the kit's contract button

"Accept and sign" (the press that accepts a proposal and makes its invoices payable) is the kit's `ContractButton`
(`src/screens/client/law.tsx`), words from legal-kit `buttonWords("acceptQuoteAndSign")`, always on (Q18): German
"Angebot zahlungspflichtig annehmen und unterschreiben" (was "Annehmen und unterschreiben"). It is drawn in the
accent in force (`--app-contract-bg: var(--accent)`, owner ruling 12-03: the contract button's colour follows the
skin's accent; face, shape and words locked), so it turns from the paid green to the studio's bronze, and it grows
to two lines where the locked words are long (390 de-DE). Moved: proposal-sign (1280, dark, 390, 390-ar, 390-de).

## A1 §4: header, footer and announcement are slots

`ClientFrame` draws the announcement (none by default), the header and the footer through the kit's slots
(`src/skin/`, the studio's own drawing `outline.tsx`), then the legal band (empty until LW). **Moved nothing** (a slot's
wrapper is `display: contents`, so the sticky header still sticks).

## A1 §5: the studio's tagline and held accent

New settings `tagline`, `accent`, `accent_dark` (public read). Nothing typed draws nothing: **moved nothing**.

## L: the early-start tick (consumer switch on)

With the studio selling to consumers in the EU (`?eu=on` in the demo), the accept step asks the legal kit's early-start
request under the terms tick: new shot `proposal-sign-eu` (1280, 390-de). With the switch off (the default, every other
shot) nothing shows.

## LW: the legal band, the legal pages, "Cancel a contract"

The legal band ("Legal notice · Privacy", and with the switch on "Withdrawal information · Cancel a contract") is drawn
after the footer on every clients' screen: every shot whose page reaches its footer moved by the band's height (57
existing shots); the enquiry form gained its privacy line ("What we do with what you send: Privacy"). New shots:
legal-notice (full; dark, 390-ar), privacy (full), withdrawal (full; 390-de, 390-ar), cancel (390, 390-de),
cancel-errors, cancel-check (390-ar), home-eu (the band with the consumer pages). 102 shots, axe clean.

## Looks: Editorial and Atelier (tokens only)

New shots for each look (`?look=` in the demo): find (1280, dark, 390-ar), home (full; 1280, dark, 390), proposal-sign
(1280, dark, 390-de), invoice (full; 1280, dark), withdrawal (1280). The clients' headings and the studio's name read
`--font-heading` (the studio's own: the same Manrope): three phone shots moved only at the studio's name in the header
(home 390, home dark-390, invoice 390-ar), the font read through a `var()` (Clinic's A1 trap).

## F4: the surface's gate (the engine's gate module)

New shots: gated-closed (1280, 390-ar), gated-invited (1280, "Sign in with another address"). 129 shots, axe clean.
