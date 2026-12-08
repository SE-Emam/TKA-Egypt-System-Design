# TKA UI Skill

How to build an interface for TKA Egypt. This skill is the TKA layer over two vendored upstream
skills, and it decides every question they leave open.

- `skills/frontend-design/SKILL.md` (Apache-2.0, vendored unmodified) gives design direction and
  argues against generic AI-looking layout. Its criticism of the SaaS-card kit - rows of identical
  cards with the same radius and the same shadow - is the same rule this system enforces.
- `skills/web-artifacts-builder/SKILL.md` (Apache-2.0, vendored unmodified) gives the single-file
  artifact build technique with its scripts.

Read them for technique. Take every value from this system.

## Precedence: TKA wins

Where an upstream skill and this repository disagree, this repository wins, without exception.
The upstream skills tell you to choose a palette and invent components. **Do not.** Colour, type,
spacing, radii, motion and components are already decided:

| Decision | Source of truth | Never do this |
| --- | --- | --- |
| Colour | `tokens.json`, generated from `panda.config.ts` | invent a hex, pick a Tailwind or shadcn palette, restate a brand value |
| Brand anchors | `#0846ED` and `#FEB700`, unchanged | derive, tint, or "improve" them |
| Type | Readex Pro, El Messiri, Amiri, self-hosted OFL | add a fourth family or fall back to Inter/Roboto |
| Components | the 15 recipes in `src/recipes/`, one module per component | write a new card, chip, banner or hero from scratch |
| Direction | RTL-first: Arabic is the default, LTR is the variant | build LTR and mirror it at the end |
| Cards | flat surfaces, one radius token, no side accent bar | the SaaS-card kit, a bar down one side of a card |
| Prohibited patterns | `docs/anti-ai-slop.md` | gradients, glassmorphism, decorative blobs, emoji as icons, fake KPI numbers |

`tokens.json` is the only source of colour. Semantic roles (`brand.500`, `actionPrimary`,
`focusRing`, `borderStrong`) are what you use; a raw hex literal outside the two brand anchors
fails the anti-slop scanner.

## Components

The recipes live in `src/recipes/`, one module per component, imported by `panda.config.ts`:

`button`, `field`, `link`, `formField`, `select`, `checkbox`, `radio`, `table`, `dialog`, `alert`,
`badge`, `tabs`, `menu`, `tooltip`, `icon`.

`docs/components.md` is the contract for each one: variants, defaults, states, keyboard and focus
behaviour, and when to use it. Read the recipe file for the exact styles and the doc for the
behaviour. If a design needs something that is not there, extend the system - do not hand-roll a
one-off component next to it.

## UI behaviours

Behaviour is part of the design system, not something to improvise. Take each of these from the
system:

### States

Every recipe declares its own `hover`, `active`, `focus-visible` and `disabled` behaviour in
`src/recipes/<component>.ts`. Read the recipe you are using instead of adding states around it:

- `_hover` and `_active` change surface and text colour only; no scale, no lift, no shadow growth.
- `_focusVisible` is declared on every interactive recipe, with `outlineWidth: "focus"` (3px) and
  `outlineOffset: "1"` (4px).
- `_disabled` drops the control to muted colour and `cursor: not-allowed`; the control keeps its
  size, and a disabled control is never the only way to learn why it is disabled - say why in text.
- `_motionReduce` swaps every transition for `instant`.

### Keyboard

`docs/components.md` documents the keyboard path per component, and `scripts/check-a11y.mjs` asserts
it in a real browser:

- Tab order follows DOM order; nothing is reachable by mouse only. `tabindex` above 0 is banned.
- Menus and selects use arrow keys and type-ahead, and close on Escape.
- The dialog is built on native `<dialog>`: `showModal()` supplies the focus trap, Escape, and the
  inert background. Focus enters the first control and returns to the trigger on close.
- Tabs support horizontal and vertical orientation with arrow keys, and Home/End.

### Focus ring

3px ring, 4px offset, on every focusable element, in both directions and both themes. It is never
removed, never replaced by a colour change, and never clipped by `overflow: hidden` on a parent.

### Motion

Motion follows the user's action only: opening a dialog, expanding a disclosure, confirming an
action. There is no fade-and-slide on every section as the page scrolls, no entrance animation on
load, no parallax. Durations come from the token scale (`instant`, `fast`, `normal`, `slow`) and
every transition honours `_motionReduce`.

### Feedback

Loading, empty and error states carry text and a next step, never colour alone:

- loading says what is happening and keeps the layout stable (no spinner-only panel);
- empty says what would appear here and offers the action that fills it;
- error says what failed, what the user can do, and keeps the entered data.

## Required first steps

1. Read `docs/components.md` for the component you are using.
2. Read `src/recipes/<component>.ts` for its states and variants.
3. Read `docs/anti-ai-slop.md` before inventing any layout.
4. Read `docs/accessibility-and-quality-gates.md` for the gate your work has to pass.
5. Take every colour from `tokens.json`; never type a hex.

## Completion report

State which recipes you used, which tokens you read, and which gate you ran. Do not claim a gate
passed without its output.
