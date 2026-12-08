# Design-system architecture

## Scope

This repository is a governed source package for the TKA Egypt design language. It is not a website starter or a claim that a separate product application has been migrated.

## Layering

1. **Brand anchors:** immutable brand values and brand-use rules.
2. **Primitive tokens:** palettes, type families, type scale, radii, and layout additions in `panda.config.ts`.
3. **Semantic tokens:** roles such as `canvas`, `foreground`, `border`, `actionPrimary`, `accent`, and status roles. Themes and components must depend on roles, not raw palette values.
4. **Recipes:** reusable patterns for repeated interactive parts. The system ships fifteen: button, link, form field, select, checkbox, radio, table, dialog, alert, badge, tabs, menu, tooltip and icon. Add a recipe only when a stable repeated pattern exists, and document it in [docs/components.md](components.md).
5. **Product composition:** pages compose semantic HTML and recipes around real tasks and content. Product content is not a token and must not be pushed into the theme.

## Source of truth

- `panda.config.ts` owns executable tokens, semantic roles and global baseline styles; the component
  recipes live in `src/recipes/`, one module per component, and the config imports them.
- `docs/brand-and-visual-language.md` explains how to use the system.
- `docs/anti-ai-slop.md` defines prohibited shortcuts and the exception process.
- `docs/accessibility-and-quality-gates.md` is the canonical accessibility and quality contract,
  including the release checklist every change is measured against.
- `docs/components.md` is the component contract, and `docs/integration-guide.md` shows a product how
  to consume the package without copying it.
- `docs/versioning.md` and `CHANGELOG.md` govern releases; `docs/decisions/` holds the dated
  decisions the docs cite.
- `AGENTS.md` provides instructions to coding agents.
- `scripts/check-design-system.mjs` and `tests/` make core invariants executable.
- `tokens.json` and `tokens.css` are **generated** from `panda.config.ts` by `npm run tokens:build`
  and committed. The showcase, the document renderers and the MCP server read them and never
  parse the config, so a reformat of `panda.config.ts` cannot break an export. `npm run tokens:check`
  fails when the artifact is stale.
- `styled-system/` is generated output. Never edit it by hand.

Do not maintain a parallel hand-written palette in a second file. Documentation may repeat approved brand anchors for clarity; executable values remain centralized.

## Technology decision

Use Panda CSS stable v1 configuration for this baseline. Do not introduce Panda CSS beta/next majors or a second styling engine without a dedicated migration proposal and a green test matrix.

## Token policy

- Feature components should use semantic colors; primitive palette tokens are for token definitions, approved recipe internals, and intentional status contexts.
- Raw hexadecimal colors in product code are a violation.
- Add role tokens only for a meaningful, reusable design role—not for a single arbitrary element.
- Do not create tokens that are synonyms without semantic distinction.
- Keep the spacing scale systematic. The system's scales are declared on top of the official Panda preset,
  replacing its spacing, duration, shadow, z-index and breakpoint scales: spacing steps 0-8 (4px base)
  plus `pageGutter` and `sectionGap`, `durations` instant/fast/normal/slow, `shadows` raised/overlay,
  `zIndex` base/sticky/dropdown/overlay/dialog/toast/tooltip, and breakpoints sm/md/lg/xl.
- `strictTokens` is on. A value outside these scales is a compile error (`tsc` rejects
  `css({ padding: "13px" })`), which `scripts/check-token-strictness.mjs` proves on every run.
- Dark semantic values are provided for core surfaces and text. A consuming app must still implement and test an intentional theme-switching contract; token definitions alone do not create a complete dark-mode experience.

## Component policy

- Prefer native semantics and small recipes before abstractions.
- Create a shared component only for a repeated interaction/pattern with consistent semantics, accessibility, states, and visual behavior.
- Every recipe must document variants, defaults, keyboard/focus behavior, states, and appropriate use.
  That contract is `docs/components.md`; the showcase renders every component from the generated
  recipe CSS and `scripts/check-a11y.mjs` asserts the documented keyboard paths in a browser.
- Avoid dozens of variants. Variants represent meaningful product decisions, not every CSS property.

## Governed document generation

The document subsystem is a consumer of the design-token layer, not a second design system:

1. JSON Schema and runtime checks validate semantic content and the selected project profile.
2. The explicit profile controls document metadata, language, direction, and supported formats only.
3. `documents/src/renderers.mjs` reads the generated token artifact and produces Markdown and HTML.
   The Office exporters (DOCX, PDF, PPTX) live in the separate `@tka-egypt/design-system-office`
   package under `documents/office/`, so the core package does not pull `docx`, `pptxgenjs` or
   `jszip`. `renderDocument` dispatches to them and fails with a clear message when the office
   package is not installed.
4. Acceptance tests validate artifacts and OOXML/PDF structure. A dedicated CI workflow converts Office/HTML outputs with LibreOffice, checks PDF text and page counts with Poppler, and uploads first-page previews.
5. Human preview review remains a distinct gate; automation must never report visual acceptance solely from successful file generation.

Profiles may not define an alternate palette, font token source, or brand identity. The protected TKA anchors are checked at runtime, and profile selection fails closed if the profile does not validate.

## Change control

Brand anchors, semantic-role meaning, default variants, focus behavior, and quality gates are system-level decisions. Propose them in a pull request with a rationale and verification; do not change them incidentally during feature work.
