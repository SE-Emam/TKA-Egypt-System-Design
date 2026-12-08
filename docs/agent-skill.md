# Agent Skill integration

## Goal

Make the TKA Egypt design system straightforward to use from compatible AI agents without
duplicating or weakening canonical design rules.

The integration is a portable Agent Skill at
[skills/tka-design-system/SKILL.md](../skills/tka-design-system/SKILL.md), with installation notes
in [skills/tka-design-system/README.md](../skills/tka-design-system/README.md). It directs agents to
governing files and verified assets rather than maintaining a competing copy of the brand
specification.

## What the skill contains

The skill is deliberately thin. Its sections map to these sources:

| Skill section | Purpose | Canonical source it defers to |
| --- | --- | --- |
| Required first steps | which files to read before working | [AGENTS.md](../AGENTS.md) |
| Portable essentials | a summary for agents that cannot read the repository | the canonical files named in each row |
| Language policy | Arabic/English selection and directional isolation | [brand](../docs/brand-and-visual-language.md) |
| Brand rules | anchors, palette roles, logo policy | [brand](../docs/brand-and-visual-language.md), [anti-AI-slop](../docs/anti-ai-slop.md) |
| Task workflow | brief, assets, composition, execution, gates, delivery | this document |
| Code and product UI | no bypass of the implementation contract | [components](../docs/components.md), [integration guide](../docs/integration-guide.md) |
| Completion report | PASS/PARTIAL/FAIL/BLOCKED with evidence | [accessibility and quality gates](../docs/accessibility-and-quality-gates.md) |

`scripts/check-docs-consistency.mjs` enforces the link from the skill to each canonical document
and fails if the skill starts restating a rule that belongs to one of them.

## Language

The skill supports Arabic and English. The task and the supplied content determine language and
direction. Arabic work must be reviewed for RTL composition, Arabic shaping, and mixed
Arabic/Latin content; English work uses LTR. Do not force one language across all tasks.

## Logo policy

The repository ships no logo. A logo must come from the brand owner; agents must never create,
derive, recolor, or rebuild one, and must never reconstruct a logo from text or ask an image model
to redraw it. If the brand owner supplies logo files, agents verify the actual image files and
select the variant that remains legible against the chosen background. The skill does not hard-code
an asset path.

## Source of truth

The skill supplements, and does not override:

- [AGENTS.md](../AGENTS.md)
- [docs/brand-and-visual-language.md](brand-and-visual-language.md)
- [docs/anti-ai-slop.md](anti-ai-slop.md)
- [docs/architecture.md](architecture.md)
- [docs/components.md](components.md)
- [docs/accessibility-and-quality-gates.md](accessibility-and-quality-gates.md)
- [docs/document-system.md](document-system.md)
- [docs/versioning.md](versioning.md) and [CHANGELOG.md](../CHANGELOG.md)
- `panda.config.ts`, `tokens.json`, and the semantic tokens derived from them
- Approved font assets, and any logo files supplied by the brand owner (the repository ships none)

For document exports, follow the document system and its acceptance gates. For application UI,
follow the Panda CSS and accessibility contracts.

## Quality and reporting

Agents must distinguish generated output from validated output, and automated checks from visual
inspection. They must not claim PASS without evidence, invent facts or URLs, or silently change
brand anchors.

## Companion UI skills

Three skills sit beside the design-system skill:

- [skills/tka-ui/SKILL.md](../skills/tka-ui/SKILL.md) - the TKA UI layer. It carries the component
  registry, the precedence rule (TKA wins over any upstream advice), and the UI behaviours section:
  states, keyboard, focus ring, motion and feedback, all sourced from this system.
- [skills/frontend-design/SKILL.md](../skills/frontend-design/SKILL.md) - vendored from
  `anthropics/skills` under Apache-2.0, unmodified, with its licence and attribution. Design
  direction and the argument against the SaaS-card kit.
- [skills/web-artifacts-builder/SKILL.md](../skills/web-artifacts-builder/SKILL.md) - vendored from
  `anthropics/skills` under Apache-2.0, unmodified, with its licence and attribution. The single-file
  artifact build technique and its scripts.

An agent building UI reads `tka-ui` first, takes colour from `tokens.json`, components from
`src/recipes/`, and behaviour from `docs/components.md`. The upstream skills supply technique only;
where they disagree with this repository, this repository wins.

## Initial acceptance test

Use the skill to produce a Facebook promotional banner from a supplied brief in Arabic and then a
separate English brief. Check:

1. any brand-owner-supplied logo is undistorted, or no logo is used (the repository ships none);
2. exact blue and yellow anchors;
3. language selection and RTL/LTR behavior;
4. exact copy and no invented registration details;
5. appropriate export dimensions and readable copy;
6. no pattern from the canonical anti-slop list;
7. actual file delivery and a truthful, evidence-based completion report.

The companion read-only MCP server is documented in [docs/mcp-server.md](mcp-server.md). It exposes
canonical rules, allowlisted reference reads, and repository image-asset discovery. It does not
generate images or claim visual validation. Keep the Skill for workflow guidance; use MCP for
structured context and tools.
