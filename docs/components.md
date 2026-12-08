# Components

Every component is a Panda recipe in `src/recipes/` (one module per component, imported by
`panda.config.ts`). This page is the contract for each one:
variants, defaults, states, keyboard and focus behaviour, and when to use it. The showcase
(`npm run showcase:build` → `site/index.html`) renders all of them from the same recipe CSS the
package ships, and `scripts/check-a11y.mjs` asserts the keyboard paths below in a real browser.

Two rules hold for all of them:

- **Native first.** A component is a styled native element (`button`, `a`, `input`, `select`,
  `dialog`, `table`, `fieldset`). Nothing here reimplements a control with `div`s, and nothing
  draws its own icon glyph: the platform keeps checkboxes, radios and selects, and the pinned
  icon set supplies every icon.
- **Tokens only.** No component declares a colour, spacing step, radius, shadow or duration of its
  own. `strictTokens` makes an off-scale value a compile error.

| Component | Recipe class | Variants | Default |
| --- | --- | --- | --- |
| Button | `tka-button` | variant primary/secondary/quiet/danger, size sm/md/lg | primary, md |
| Link | `tka-link` | variant inline/standalone/quiet, tone brand/neutral | inline, brand |
| Text field | `tka-field` | none (states only) | — |
| Form field | `tka-form-field` | state default/invalid/disabled | default |
| Select | `tka-select` | size sm/md/lg | md |
| Checkbox | `tka-checkbox` | none (states only) | — |
| Radio | `tka-radio` | none (states only) | — |
| Table | `tka-table` | density comfortable/compact, numeric true | comfortable |
| Dialog | `tka-dialog` | size sm/md/lg | md |
| Alert | `tka-alert` | tone info/success/warning/danger | info |
| Badge | `tka-badge` | tone neutral/brand/success/warning/danger, size sm/md | neutral, md |
| Tabs | `tka-tabs` | orientation horizontal/vertical | horizontal |
| Menu | `tka-menu` | size sm/md | md |
| Tooltip | `tka-tooltip` | placement top/bottom/inlineStart/inlineEnd | top |
| Icon | `tka-icon` | size sm/md/lg | md |

## Button

- **Variants:** `primary` (one per context), `secondary`, `quiet`, `danger`. **Sizes:** `sm`, `md`, `lg`.
- **States:** hover, active, focus-visible, disabled. Loading is the caller's job: keep the label,
  set `aria-busy="true"` and disable the control.
- **Keyboard and focus:** native `button`/`a`, so Enter and Space work. Focus ring is 3px with a
  4px offset and is never removed. Target height is 44px (`sizes.control`), 40px for `sm`.
- **Use when** the user commits an action. Never use a button for navigation, and never style a
  `div` as one.

## Link

- **Variants:** `inline`, `standalone` (icon may follow), `quiet`. **Tones:** `brand`, `neutral`.
- **States:** hover, focus-visible, visited (unchanged on purpose: a design system cannot know
  whether a visited link should look different in a product).
- **Keyboard and focus:** native `a`; the ring is on the link box. Underline is on by default, so
  the link is distinguishable without colour.
- **Use when** the user goes somewhere. An icon inside a link is `aria-hidden`; the text is the
  accessible name.

## Text field and form field

- **Form field slots:** `root`, `label`, `required`, `help`, `error`, `control`. **States:**
  default, invalid, disabled.
- **States on the field:** placeholder, focus-visible, disabled, invalid.
- **Keyboard and focus:** Tab reaches the control; the label is a real `<label for>`; help and
  error are linked with `aria-describedby` and the control carries `aria-invalid="true"`.
- **Use when** collecting text. The error is text plus an icon, never colour alone. A required
  field shows a visible marker and also sets `required`.

## Select

- **Sizes:** `sm`, `md`, `lg`. **States:** focus-visible, disabled, invalid.
- **Keyboard and focus:** the native list keeps its own behaviour (arrows, type-ahead, Escape).
  The chevron is `lucide-static` placed by the caller, not a background image.
- **Use when** there are more than about five options and the order matters. Fewer than that, use
  radios.

## Checkbox and radio

- **States:** checked, indeterminate (checkbox), focus-visible, disabled, invalid.
- **Keyboard and focus:** Space toggles a checkbox; arrow keys move within a radio group. The
  group sits in a `fieldset` with a `legend` that names the question.
- **Use when** the choice is independent (checkbox) or exclusive (radio). Both are tinted with
  `accent-color`, so the platform keeps its glyph and high-contrast support.

## Table

- **Variants:** `density` comfortable/compact; `numeric` aligns figures and switches to tabular
  numerals. **Slots:** wrapper, table, caption, head, row, headerCell, cell.
- **States:** row hover; nothing else is invented.
- **Keyboard and focus:** a data table is not interactive; if a row acts like a link, put a real
  link in a cell rather than making the row clickable.
- **Use when** the content is tabular. Always name the table (caption or a preceding heading) and
  set `scope="col"` on header cells.

## Dialog

- **Sizes:** `sm`, `md`, `lg`. **Slots:** panel, header, title, body, footer, close.
- **States:** open, closed. The scrim is the `scrim` token, not a shadow.
- **Keyboard and focus:** built on native `<dialog>`; `showModal()` supplies the focus trap,
  Escape and the inert background. Focus enters the first control, returns to the trigger on
  close, and the panel is labelled by its title.
- **Use when** the user must decide before continuing. Not for confirmations that can be inline.

## Alert and badge

- **Alert tones:** `info`, `success`, `warning`, `danger`. **Badge tones:** the same plus
  `neutral` and `brand`; badge sizes `sm`, `md`.
- **States:** static; an alert may appear and disappear but does not animate beyond a short
  transition.
- **Keyboard and focus:** neither is focusable. Use `role="status"` for information and
  `role="alert"` only for something that must interrupt.
- **Use when** the page has a state to report (alert) or a short label to show (badge). A badge
  never carries the only copy of an error.

## Tabs

- **Variants:** `orientation` horizontal/vertical. **Slots:** root, list, tab, panel.
- **States:** selected (`aria-selected`), hover, focus-visible, disabled.
- **Keyboard and focus:** roving tabindex; Left/Right (or Up/Down when vertical) move and select,
  Home and End jump to the ends, and only the selected tab is in the tab order. Panels are
  focusable so the content can be read without tabbing through it.
- **Use when** one of a few peer views is shown at a time. Not for steps in a flow.

## Menu

- **Sizes:** `sm`, `md`. **Slots:** root, list, item, separator.
- **States:** open/closed, hover, focus-visible, disabled item.
- **Keyboard and focus:** the trigger owns `aria-haspopup`, `aria-expanded` and `aria-controls`.
  ArrowDown opens on the first item, Up/Down cycle, Home/End jump, Escape closes and returns focus
  to the trigger, Tab closes. Disabled items stay visible and are skipped.
- **Use when** a short list of actions hangs off one control. Not for navigation menus.

## Tooltip

- **Placements:** `top`, `bottom`, `inlineStart`, `inlineEnd`.
- **States:** hidden, shown. Shown on hover and on keyboard focus; Escape dismisses.
- **Keyboard and focus:** linked with `aria-describedby`; the bubble is not focusable and does not
  take pointer events.
- **Use when** a short hint helps. Never put information the user needs to finish the task in a
  tooltip, and never rely on hover alone to reveal something.

## Icon

- **Set:** [Lucide](https://lucide.dev), pinned as `lucide-static` (ISC licence) in
  `devDependencies` at an exact version. The showcase inlines the SVGs at build time; no icon is
  hand-drawn and no second set is mixed in.
- **Sizes:** `sm` 16px, `md` 20px, `lg` 24px. Colour is `currentColor`.
- **Accessibility:** a decorative icon is `aria-hidden="true"`. An icon-only control carries an
  `aria-label` on the control, not on the `svg`.
- **Use when** the icon improves recognition. Emoji are never interface icons.

## What is not a component

Page composition, layout patterns and product content are not recipes. The system ships no card,
no hero and no marketing section: those are product decisions that must come from a real
information hierarchy (see `docs/anti-ai-slop.md`).
