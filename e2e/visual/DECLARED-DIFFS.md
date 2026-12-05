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
the desk keeps its own. 22 shots moved, only at those edges: find (390, 390-ar, dark-390), find-check (390, 390-ar),
expired 390-ar, enquire (1280, dark, 390, 390-ar), enquire-errors, home 390-ar, language-menu 390-ar, proposal-sign
(390, 390-ar, 390-de), project 390-ar, review (1280, 390, 390-ar), statement 390-ar, brief 390.
