# TKA Egypt — Design System

**Execution standard:** brand-first, accessible, restrained, and enforceable.

This repository defines the visual and implementation contract for TKA Egypt products. It is the source of truth for brand tokens, Panda CSS recipes, visual-quality rules, accessibility gates, and AI-agent behavior. It does not claim to be the finished design of any product website.

## Brand invariants

| Decision | Rule |
|---|---|
| Primary brand blue | `#0846ED` |
| Brand yellow | `#FEB700` |
| Supporting palette | White and a measured neutral-gray scale |
| Styling system | Panda CSS v1 stable configuration |
| Visual direction | Editorial clarity and precision, with restrained enterprise structure |
| Directionality | RTL-first for Arabic experiences; LTR must be explicitly tested |
| Default components | Prohibited unless explicitly reviewed and adopted |
| AI-generated UI | Must comply with [Anti-AI-Slop rules](docs/anti-ai-slop.md) |

The brand colors are not interchangeable: blue carries primary actions and links; yellow is an accent and must not carry small white text. Use semantic tokens instead of raw color literals.

## Start here

- Design system showcase: not hosted. Build it locally with `npm run showcase:build`; it writes `site/index.html` (tokens, typography, accessible controls, dark mode, RTL/LTR behavior).

1. [Brand and visual language](docs/brand-and-visual-language.md)
2. [Anti-AI-Slop rules](docs/anti-ai-slop.md)
3. [Architecture and token contract](docs/architecture.md)
4. [Accessibility and quality gates](docs/accessibility-and-quality-gates.md)
5. [Agent instructions](AGENTS.md)
6. [Portable TKA Design System Agent Skill](skills/tka-design-system/README.md) — reusable workflow for Arabic/English social creatives, presentations, and product design with repository-grounded brand rules.
7. [TKA Design System MCP Server](docs/mcp-server.md) — local read-only MCP tools for canonical rules, reference documents, and real image-asset discovery.

## Local checks

Requires Node.js 22+ and npm.

```sh
npm install
npm run check
npm run showcase:build
```

The check pipeline validates brand invariants, contrast expectations, architecture documentation, static anti-slop rules, TypeScript configuration, and Panda CSS code generation. The generated `styled-system/` directory is build output; do not hand-edit or commit it.

## Install in a product

The package is installable from git. It is not published to the npm registry, and the repository has no tags or releases yet, so until a release tag exists install from a branch or commit:

```sh
npm install --save-dev github:SE-Emam/TKA-Egypt-System-Design#main
```

After the owner creates a release tag (for example `v0.2.0`, matching `package.json`), pin to it instead:

```sh
npm install --save-dev github:SE-Emam/TKA-Egypt-System-Design#v0.2.0
```

`@pandacss/dev` is a peer dependency (`^1.12.1`); install it in the consuming product. The package exposes `@tka-egypt/design-system/panda.config` (the token and recipe config, shipped as TypeScript source), `@tka-egypt/design-system/documents` (the document renderers), and `@tka-egypt/design-system/mcp` (the MCP server). A registry publish would need an npm account and scope owned by the brand owner and is not done here.

## License

Apache-2.0, see [LICENSE](LICENSE). The licence covers code and documentation only. It does not grant rights to the TKA Egypt name or any logo; the repository ships no logo.

## Change policy

Changes to brand colors, semantic meanings, component recipes, exceptions, or accessibility gates require a focused pull request explaining the reason, affected surfaces, evidence, and regression coverage. No silent brand drift and no unreviewed global restyling.

## Status

This repository holds the baseline TKA Egypt design-system contract: brand and semantic tokens and two Panda CSS recipes (`button`, `field`) in `panda.config.ts`, the governing docs, a profile-governed document renderer, a portable agent skill, a read-only MCP server, and the quality-gate tests and CI workflows. No separate TKA product site has integrated it yet.

The repository ships no logo. Logo files come only from the brand owner and must not be created, derived, recolored, or rebuilt from this repository's tokens or text. The showcase is not hosted anywhere; build it locally as described above.

## Governed document generation

This design system also includes a profile-governed document renderer for Arabic RTL and explicit LTR documents. One validated content contract can generate Markdown, HTML, DOCX, PDF, and PPTX; the exporters derive brand tokens from `panda.config.ts`, not a parallel color palette.

- [Document-system architecture and acceptance gates](docs/document-system.md)
- [Default TKA document profile](documents/profiles/tka-default.json)
- [Real Arabic RTL acceptance fixture](documents/examples/acceptance-sample.json)

```sh
npm install
npm run check:documents
npm run docs:fixtures -- --out .test-artifacts/documents
npm run docs:visual-check -- .test-artifacts/documents
```

Generate a single document with `npm run docs:render -- --input documents/examples/acceptance-sample.json --format html --out output/report.html`. The PDF export requires an Arabic-capable TrueType font; the CI workflow installs DejaVu and performs LibreOffice/Poppler rendering checks. Read the document-system guide for the five formats, font setup, and the evidence required before calling a release accepted.
