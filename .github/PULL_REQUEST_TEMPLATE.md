## Purpose

What user or engineering problem does this change solve?

## Design-system impact

- [ ] No brand-anchor change (canonical: [brand and visual language](../docs/brand-and-visual-language.md))
- [ ] Token/recipe change explained, or none
- [ ] Any exception to Anti-AI-Slop is named and justified (canonical: [anti-AI-slop](../docs/anti-ai-slop.md))
- [ ] No new visual or styling dependency without review; new dependencies are listed with licence

## Verification

Run the canonical release checklist in
[accessibility and quality gates](../docs/accessibility-and-quality-gates.md) and paste the result
here. Do not restate the checklist in this template: it changes in one place only.

| Gate | Result (PASS / PARTIAL / BLOCKED) | Evidence |
| --- | --- | --- |
| `npm run check` | | |
| `npm run check:documents` (when documents are touched) | | |
| Keyboard, focus, RTL/LTR, narrow and wide viewports | | |
| Contrast, target size, reduced motion | | |

## Document-system impact (when applicable)

Follow [document-system](../docs/document-system.md). In short: the content and profile validate
against the committed schemas, real artifacts exist for every affected format, the render and
extraction checks pass, and preview images were inspected or visual review is marked PARTIAL.

## Evidence and limitations

Link screenshots, recordings, test output, or measurements that actually exist. State what was not
tested; do not claim unverified checks passed.
