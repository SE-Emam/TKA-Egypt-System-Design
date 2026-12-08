# 2026-10-24 — Bright blue `#1C62FF` as a secondary accent

**Status:** accepted. **Supersedes:** none.

## Context

Royal blue `#0846ED` is the brand anchor and carries primary actions and links. In a few
compositional roles it is too heavy: a large editorial highlight, a chart series that sits beside
a primary action, a selected marker on a dark surface. Those roles needed a lighter blue that is
recognisably the same family without becoming a second brand color.

## Decision

Add `#1C62FF` as the primitive `vivid.500` and the semantic role `highlight`, for secondary
emphasis only.

Measured contrast (WCAG 2.x relative luminance, computed from the hex values):

| Pair | Ratio | What it permits |
| --- | --- | --- |
| `#1C62FF` on white `#FFFFFF` | 4.95:1 | AA normal text (4.5:1), not AAA (7:1) |
| `#1C62FF` on the dark canvas `#0E131B` | 3.76:1 | AA large text (3:1) only |
| White on `#1C62FF` | 4.95:1 | AA normal text on the highlight surface |

## Consequences

- `highlight` is never a primary action, never a link color, and never replaces either anchor.
- The role does not carry body or small text. On white it would pass AA for small text, but the
  role is a hierarchy decision, not a contrast shortcut: body copy stays on `foreground`, and on
  the dark canvas small text would fail (3.76:1). Large emphasis on dark is allowed at 3.76:1.
- White is the approved foreground on `highlight`; dark text on it is not.
- The rationale in `docs/brand-and-visual-language.md` quotes these numbers and must be updated
  with any new measurement, not restated from memory.
