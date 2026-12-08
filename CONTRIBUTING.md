# Contributing

This repository is the governed source of the TKA Egypt design language. Changes here reach every
product that consumes the package, so the bar is evidence, not enthusiasm.

## Before you start

1. Read [AGENTS.md](AGENTS.md) and the canonical documents it links: the
   [brand and visual language](docs/brand-and-visual-language.md), the
   [anti-AI-slop standard](docs/anti-ai-slop.md), and
   [accessibility and quality gates](docs/accessibility-and-quality-gates.md). Do not work from
   memory of them: the links are the contract.
2. Check whether the change belongs here. A one-off layout for a single product page belongs in
   that product. A token, a recipe, a gate, or a documented rule belongs here.
3. Install with the committed lockfile:

   ```sh
   npm ci
   npm run check
   ```

## What a change needs

- **A reason.** Which user or engineering problem it solves, and what it affects.
- **Token discipline.** Semantic tokens in components, no raw colour, spacing, radius or shadow
  values. `strictTokens` will reject an off-scale value; do not work around it.
- **Accessibility.** The canonical requirements and release checklist are in
  [docs/accessibility-and-quality-gates.md](docs/accessibility-and-quality-gates.md). Run the
  checklist; the automated gates are a floor, not the whole review.
- **RTL and LTR.** Arabic is the primary direction. Test both, at a narrow and a wide viewport.
- **Evidence.** Patch, test output, screenshots or measurements that actually exist. Report each
  gate as PASS, PARTIAL, BLOCKED, or FAIL, and say what you could not test.
- **A changelog entry** under `## [Unreleased]` in [CHANGELOG.md](CHANGELOG.md). Do not bump the
  version: releases are the owner's decision, per [docs/versioning.md](docs/versioning.md).
- **A decision record** in [docs/decisions/](docs/decisions/README.md) when the change settles a
  question the docs will cite later (a palette value, a font, a policy).
- **Dependencies named with their licence** in the change description, with the functional gap they
  fill and their bundle, accessibility and maintenance impact.

## Running the gates

| Command | What it covers |
| --- | --- |
| `npm run check` | tokens, strictness, unit tests, typecheck, CSS snapshot, showcase build, axe and keyboard gate, visual snapshots |
| `npm run check:documents` | document policy and export tests |
| `npm run docs:fixtures -- --out .test-artifacts/documents` | real artifacts in all five formats |
| `npm run docs:visual-check -- .test-artifacts/documents` | LibreOffice/Chromium rendering, Poppler extraction, page previews |
| `npm run visual:update` | regenerate the visual baselines (review the diff before committing) |

`npm run docs:visual-check` needs LibreOffice, Poppler and a Chromium-compatible browser. When they
are unavailable, report the render gate as PARTIAL, not PASS.

## Dependencies and the lockfile

The lockfile is committed and CI installs with `npm ci`. Add a dependency by changing
`package.json` and committing the regenerated `package-lock.json` in the same change. Dependabot
opens update pull requests; do not hand-edit the lockfile to satisfy it.

The Office exporters live in `documents/office/` with their own `package.json`. Their libraries
(`docx`, `pptxgenjs`, `jszip`) are installed in this repository as dev dependencies so the office
package can be tested in place; the published core package does not depend on them.

## Review

A reviewer asks for changes when a rule from the canonical documents is broken without a named
exception, when evidence is missing or invented, or when a gate is reported as passing without a
run. Exceptions are named, justified, and scoped to one element; silence is not approval.
