---
name: tka-design-system
description: Create or review TKA Egypt branded visual assets and design deliverables using the official TKA design system. Use for social banners, posters, marketing creatives, presentations, product UI, and other visual work in Arabic or English.
---

# TKA Egypt Design System Skill

## Purpose

Produce task-appropriate design deliverables that follow the repository's actual TKA Egypt
identity. This skill is an agent-facing entry point, not a replacement for canonical rules, tokens,
logo assets, or validation tools. It does not keep its own copy of the brand specification: every
rule below points at the file that owns it.

## Required first steps

1. Identify the repository root and current revision. Fetch or update the repository, or inspect
   the current remote main, before relying on local files. Never assume a stale checkout is current.
2. Read the canonical files for the task, in this order:
   - [AGENTS.md](../../AGENTS.md) — the working contract
   - [Brand and visual language](../../docs/brand-and-visual-language.md) — anchors, palette,
     typography, shape and depth (canonical)
   - [Anti-AI-Slop standard](../../docs/anti-ai-slop.md) — prohibited patterns and the rejection
     checklist (canonical)
   - [Accessibility and quality gates](../../docs/accessibility-and-quality-gates.md) — canonical
     accessibility, target size, keyboard and release checklist
   - [Components](../../docs/components.md) when a product UI is involved
   - [Architecture](../../docs/architecture.md) when tokens or recipes are involved
   - [Document system](../../docs/document-system.md) when the deliverable is DOCX, PDF, Markdown,
     HTML or PPTX
   - [Versioning](../../docs/versioning.md) and [CHANGELOG](../../CHANGELOG.md) when the task touches
     a release
3. Check for logo assets by inspecting the current repository tree and file types. This repository
   ships no logo. A logo must be supplied by the brand owner. If files are supplied, verify that the
   chosen one is a real, readable image and pick the variant with adequate contrast for the actual
   background; never treat text, Base64 text, a broken URL, or a placeholder as a logo. If none is
   supplied, produce the deliverable without a logo or ask the brand owner for one, and say so in
   the delivery notes.
4. Read the tokens and assets the task needs. `tokens.json` is the generated artifact with the
   primitives, the semantic roles per mode, and the scales; do not invent token names, file paths,
   logo variants, font availability, brand claims, or content that was not supplied.
5. Determine the deliverable, platform, audience, language, dimensions, and output format. Ask only
   for a detail that materially blocks execution; otherwise use a documented default and state it.

## Portable essentials

A summary for agents that cannot read the repository files. Each line names the canonical source;
if this summary and that file disagree, the file wins.

| Essential | Canonical source |
| --- | --- |
| Royal blue `#0846ED` is the primary anchor; yellow `#FEB700` is an accent with dark text on it | [brand](../../docs/brand-and-visual-language.md) |
| Bright blue `#1C62FF` is a secondary emphasis role, never a primary action, link, or small text | [decision record](../../docs/decisions/2026-10-24-bright-blue.md) |
| Readex Pro for body and UI, El Messiri for display, Amiri for quotations only | [decision record](../../docs/decisions/2026-10-21-fonts.md) |
| Prohibited visual patterns, including the card side-accent bar | [anti-AI-slop](../../docs/anti-ai-slop.md) |
| 44px default target, visible focus, reduced motion, RTL first | [accessibility](../../docs/accessibility-and-quality-gates.md) |
| No logo is ever created, derived, recolored, or rebuilt | [brand](../../docs/brand-and-visual-language.md) |

## Language policy

- Select Arabic or English from the task and the supplied content. This skill and the repository
  work in either language.
- Preserve the user's language. Do not translate names, dates, times, claims, or technical terms
  unless asked or needed for clarity.
- For Arabic, use true RTL composition, suitable Arabic typography, correct punctuation and
  shaping, and directional isolation for URLs, phone numbers, Latin acronyms, and numbers.
- For English, use LTR composition while retaining the TKA rules.
- For mixed-language work, define the primary language and direction, and isolate embedded
  opposite-direction text.
- Proofread all visible copy. Do not let an image model be the final authority on exact text. If
  text rendering may be unreliable, compose the visual in a layout tool and place text as editable
  or programmatically rendered text.

## Brand rules

Follow the canonical documents; do not restate them from memory:

- [Brand and visual language](../../docs/brand-and-visual-language.md) for anchors, palette roles,
  contrast, typography, shape and depth, motion, layering and breakpoints.
- [Anti-AI-Slop standard](../../docs/anti-ai-slop.md) for prohibited patterns and the review
  checklist. Its rules apply to every deliverable, including social creatives and posters, not only
  to product UI.
- The repository ships no logo. Use only an official file supplied by the brand owner, preserve
  aspect ratio, colours and clear space, and never create, derive, redraw, recolor, crop, distort or
  add effects to a logo.
- Do not imply a partnership, accreditation, guarantee, certification, price, date, registration URL
  or other claim unless it was supplied or verified. Preserve supplied claims faithfully without
  representing them as independently verified.

## Task workflow

1. **Brief extraction:** message, audience, channel, language, dimensions, CTA if supplied, assets,
   constraints.
2. **Asset and tool check:** brand-owner-supplied logo files (the repository ships none), fonts,
   design or rendering tools, export capabilities. If a capability is missing, state the limitation
   and choose a valid available workflow; never claim an output was created when it was not.
3. **Composition:** design for the target platform and task, not a template. One primary message, a
   clear hierarchy, supporting detail, and a restrained CTA only if supplied.
4. **Execution:** use an available layout, HTML/CSS, SVG, presentation, or image tool. For exact
   logos and text, composite the actual asset and render text reliably instead of asking an image
   model to recreate either.
5. **Quality gates:** dimensions and export format; supplied logo intact and legible; exact anchors
   and restrained accent; spelling, facts, dates, punctuation and language; Arabic RTL shaping and
   mixed-script direction; clipping, empty areas, low-resolution assets, illegible text; the
   canonical anti-slop checklist; unsupported claims.
6. **Delivery:** the actual artifact, a real path or link, dimensions and format, a concise summary
   of checks, and the limitations. Never fabricate file links, test output, or visual inspection.

## Facebook banner example

For a Facebook banner advertising a free beginner course about using AI for daily task and business
management:

- Keep the supplied title and claims faithful.
- Make "free", the Saturday 6:00 PM schedule, the practical projects, and the TKA-Egypt certificate
  claim clear and correctly written if the brief includes them.
- Include a logo only if the brand owner supplied one; this repository ships none.
- Do not invent a registration link, phone number, start date, certificate authority, or course
  duration.
- Confirm placement and pixel dimensions if they are not specified and would change the
  deliverable; otherwise state the chosen dimensions.
- If image generation struggles with Arabic text, build the visual separately and add the Arabic
  copy with a reliable layout renderer.

## Code and product UI

This marketing workflow is not permission to bypass the implementation contract. Follow Panda CSS,
semantic tokens, the component recipes in [docs/components.md](../../docs/components.md), the
accessibility gates, RTL/LTR tests, and
[the integration guide](../../docs/integration-guide.md). Do not add Tailwind, an unapproved UI
library, or a second styling system.

## Completion report

Report each relevant gate as PASS, PARTIAL, FAIL, or BLOCKED with evidence. Distinguish automated
checks from human visual review: if rendered output was not inspected, visual review is PARTIAL. Do
not change protected brand rules or the design-system engine without explicit authorization.

## Building product UI

For interface work, use [skills/tka-ui/SKILL.md](../tka-ui/SKILL.md) with this skill. It carries the
component registry in `src/recipes/`, the precedence rule over the vendored upstream skills, and the
UI behaviours section (states, keyboard, focus ring, motion, feedback). Colour comes from
`tokens.json`; behaviour comes from `docs/components.md`.
