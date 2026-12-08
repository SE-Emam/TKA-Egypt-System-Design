# Instructions for coding agents — TKA Egypt

These instructions are mandatory for any agent or contributor working in this repository or a
product consuming this system.

## Before editing

1. Inspect the repository, its active branch, package scripts, and relevant source files. Do not
   infer the stack or fabricate paths.
2. Read this file, then the canonical documents for the area you touch:
   [brand and visual language](docs/brand-and-visual-language.md),
   [architecture and token contract](docs/architecture.md),
   [components](docs/components.md),
   [accessibility and quality gates](docs/accessibility-and-quality-gates.md), and
   [anti-AI-slop](docs/anti-ai-slop.md).
3. Reuse existing primitives, semantic tokens, and recipes before introducing anything new.
4. Identify the actual user goal, primary action, content hierarchy, responsive states,
   loading/empty/error states, keyboard path, and RTL/LTR behavior before implementation.

## Where each rule lives

One canonical copy per topic. Everything else links to it, so the copies cannot drift apart.

| Topic | Canonical document |
| --- | --- |
| Brand anchors, palette, typography, shape and depth | [docs/brand-and-visual-language.md](docs/brand-and-visual-language.md) |
| Accessibility, target size, keyboard, motion, release checklist | [docs/accessibility-and-quality-gates.md](docs/accessibility-and-quality-gates.md) |
| Prohibited visual patterns and the agent rejection checklist | [docs/anti-ai-slop.md](docs/anti-ai-slop.md) |
| Token and recipe architecture, the token artifact | [docs/architecture.md](docs/architecture.md) |
| Component contract | [docs/components.md](docs/components.md) |
| Document formats and acceptance evidence | [docs/document-system.md](docs/document-system.md) |
| Versions, releases, changelog rules | [docs/versioning.md](docs/versioning.md) |

`scripts/check-docs-consistency.mjs` fails when a canonical document is missing, when a rule is
restated outside its canonical home, when a relative link does not resolve, or when a doc cites a
decision date with no record in `docs/decisions/`.

## Hard brand rules

- Exact brand anchors: royal blue `#0846ED`; yellow `#FEB700`. Never silently alter, approximate,
  swap, or add a competing primary color.
- Use Panda CSS and tokens. Do not introduce Tailwind, a second styling engine, global ad-hoc
  utility systems, or an unapproved UI library.
- Use semantic tokens in application code. Never hard-code raw colors, one-off spacing, border
  radii, shadows, or typography in feature components. `strictTokens` makes an off-scale value a
  compile error; do not work around it.
- Blue is the primary-action color. Yellow is an accent; use dark readable text on yellow. Never
  put small white text on yellow.
- Use icons from the pinned icon package (`lucide-static`, see `docs/components.md`) only. Do not
  hand-draw an icon, mix icon sets, or use emoji as UI icons.
- Never create, derive, recolor, or rebuild a logo. The repository ships none; logo files come only
  from the brand owner. Fix wording instead.
- Prohibited visual patterns and the review checklist are canonical in
  [docs/anti-ai-slop.md](docs/anti-ai-slop.md). Read them there; do not restate them here.
- Do not add component libraries or dependencies without explaining the functional gap and
  reviewing bundle, accessibility, license, and maintenance impact. New dependencies are named in
  the delivery report with their licence.

## Document-system rules

1. Read [docs/document-system.md](docs/document-system.md) before creating DOCX, PDF, Markdown, HTML,
   or PPTX documents.
2. Resolve the target project profile under `documents/profiles/`. Use `tka-default` only as an
   explicit fallback and disclose that fallback. A profile may restrict formats; respect that.
3. Treat `panda.config.ts` as the sole executable design-token source, and `tokens.json` as the
   artifact every consumer reads. Profiles refer to token names and must not duplicate hex values
   or override protected TKA anchors.
4. Keep content separate from presentation and preserve semantic order, language, and direction.
5. Do not claim a format is accepted merely because an exporter exists. Generate an actual
   artifact and run structural and render/extraction acceptance checks. Human visual review
   remains PARTIAL until CI preview images have been inspected.
6. Run `npm run check`, `npm run check:documents`, `npm run docs:fixtures -- --out .test-artifacts/documents`,
   and `npm run docs:visual-check -- .test-artifacts/documents` before reporting completion.
7. Select a profile explicitly. A missing profile is a hard error; never silently substitute a
   different project identity.
8. Never invent project logos, identity data, fonts, or brand overrides. PDF export requires
   LibreOffice (soffice) and an Arabic-capable system font; do not commit font binaries without a
   license review. The product fonts are the documented exception and ship with their OFL texts.

## Implementation rules

- Check installed package versions and official docs before writing version-sensitive code. Do not
  upgrade to a major or beta release without an explicit decision.
- Define new reusable components only when a real repeated pattern exists. Keep one-off
  compositions local.
- Accessibility is not a section of this file: the canonical requirements, including native
  controls first, every required state, visible focus, target size, reduced motion, and the
  release checklist, are in
  [docs/accessibility-and-quality-gates.md](docs/accessibility-and-quality-gates.md). Follow that
  list and run its checklist before reporting.
- Support Arabic RTL from layout decisions, not last-minute CSS patches. Use logical properties and
  test long Arabic copy, mixed Arabic/Latin text, numbers, and form errors.
- Never falsify test results, screenshots, browser checks, measurements, or integration status.
  Label unverified work as unverified.

## Required before reporting completion

Run `npm run check` and the document gates that apply. Review the actual diff for token bypasses,
arbitrary values, layout regressions, and anti-slop violations. When a real product UI is involved,
provide screenshots at narrow and wide viewports, test keyboard-only operation and RTL, and report
what could not be tested.

Report PASS / PARTIAL / BLOCKED for each gate, against the canonical release checklist in
[docs/accessibility-and-quality-gates.md](docs/accessibility-and-quality-gates.md). Do not claim the
design system has been integrated into another repository unless that integration was actually made
and verified.

## Repository conventions

- `npm ci` installs the committed lockfile; do not run `npm install` to add a dependency without
  committing the updated `package-lock.json` in the same change.
- Build output (`styled-system/`, `site/`, `.test-artifacts/`) is generated and never committed.
- Every change carries its evidence: patch, test output, and screenshots or measurements that
  actually exist.
