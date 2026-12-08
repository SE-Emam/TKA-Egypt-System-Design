# Integration guide

How a product takes this system and uses it. Everything below is verified by
`examples/minimal-app`, which is built and inspected by `tests/example-app.test.mjs` on every
`npm run check`.

## 1. Install

The package is not on the npm registry. Install it from a commit or a release tag:

```sh
npm install --save-dev github:SE-Emam/TKA-Egypt-System-Design#main
# or, once a tag exists (see docs/versioning.md):
npm install --save-dev github:SE-Emam/TKA-Egypt-System-Design#v0.2.0
```

`@pandacss/dev` is a peer dependency (`^1.12.1`) and belongs to the product, not to this package:

```sh
npm install --save-dev @pandacss/dev@^1.12.1
```

The document exporters are a separate package. Install it only if the product generates DOCX, PDF
or PPTX:

```sh
npm install --save-dev github:SE-Emam/TKA-Egypt-System-Design#main --workspace=documents/office
```

The core package (`@tka-egypt/design-system`) ships tokens, recipes, the Markdown and HTML
renderers, the MCP server and the fonts. It does not ship `docx`, `pptxgenjs` or `jszip`.

## 2. Point Panda at the system

The package exports its whole Panda config, so a product composes it instead of copying it:

```ts
// panda.config.ts in the product
import { defineConfig } from "@pandacss/dev";
import { tkaSystem } from "@tka-egypt/design-system/panda.config";

export default defineConfig({
  ...tkaSystem,
  include: ["./src/**/*.{ts,tsx,html}"],
  outdir: "styled-system",
  clean: true,
});
```

Three things come across with that spread and must not be re-declared in the product:

- `strictTokens: true` and the narrowed preset, so an off-scale spacing, duration, shadow,
  z-index or breakpoint value fails to compile.
- The `dark` condition, which is `[data-theme="dark"] &`. Theme switching is setting
  `data-theme="dark"` on the root element, not a second config.
- `staticCss`, which emits every recipe class the system documents. A product that writes class
  names in HTML instead of calling `css()` keeps working because of it.

Do not add a second styling engine, a component library, or a parallel token palette. If the
product needs a value the system does not have, add it here, in this repository, as a token.

## 3. Load the CSS and the fonts

```ts
import "@tka-egypt/design-system/tokens.css"; // token variables, including the dark values
import "@tka-egypt/design-system/fonts/fonts.css"; // Readex Pro, El Messiri, Amiri + fallbacks
```

`tokens.css` is generated from `panda.config.ts` by `npm run tokens:build` and checked for
staleness by `npm run tokens:check`; it is not hand-written. The `woff2` files sit next to
`fonts.css` and are referenced relatively, so they ship with the package.

## 4. Use two recipes

```html
<button class="tka-button tka-button--variant_primary tka-button--size_md" type="button">
  حفظ التغييرات
</button>

<div class="tka-alert tka-alert--tone_warning" role="status">
  <p class="tka-alert__title">لم يتم حفظ المسودة</p>
  <p class="tka-alert__body">تحقق من الاتصال ثم أعد المحاولة.</p>
</div>
```

Or from TypeScript with the generated helpers:

```ts
import { css } from "../styled-system/css";

const primary = css({ /* token-backed values only */ });
```

Either way the values come from tokens. `docs/components.md` is the contract for each component:
variants, defaults, states, keyboard behaviour and when to use it.

## 5. Theme switch

```html
<button id="theme" class="tka-button tka-button--variant_secondary tka-button--size_md"
        type="button" aria-pressed="false">الوضع الداكن</button>
<script>
  const root = document.documentElement;
  const toggle = document.getElementById("theme");
  toggle.addEventListener("click", () => {
    const dark = root.dataset.theme !== "dark";
    root.dataset.theme = dark ? "dark" : "light";
    toggle.setAttribute("aria-pressed", String(dark));
  });
</script>
```

Every semantic role (`canvas`, `surface`, `foreground`, `border`, `actionPrimary`, …) has a light
and a dark value in `tokens.json`. Components never read a primitive directly, so the switch needs
no component change. Respect `prefers-color-scheme` by setting the initial `data-theme` from it if
the product wants system-follow behaviour; the system does not force either default.

## 6. Consume tokens as data

`tokens.json` carries the primitives, the semantic roles resolved per mode, and the scales with
their CSS variable names. Charts, emails, native apps and the MCP server read it instead of
parsing the config:

```js
import tokens from "@tka-egypt/design-system/tokens.json" with { type: "json" };
const blue = tokens.colors["brand.500"]; // #0846ED
const dark = tokens.semantic.surface.dark;
```

## 7. Copy the gates into the product

The gates here test this repository's showcase. A product should run the same kinds of checks
against its own pages, not claim this repository's green run as its own:

- `axe` for WCAG 2.2 A/AA on real pages, in light and dark, LTR and RTL.
- Playwright snapshots at a narrow and a wide viewport, in both directions.
- Keyboard paths: skip link, dialog focus trap and restore, tab arrows, menu Escape, tooltip on
  focus.
- Target size: default controls at least 44px tall.

See `docs/accessibility-and-quality-gates.md` for the canonical list.

## 8. Checklist before shipping an integration

- [ ] `strictTokens` still on; no raw hex, spacing or radius values in product components.
- [ ] Both brand anchors unchanged, asserted in the product's own test.
- [ ] Fonts self-hosted from this package, no third-party font CDN.
- [ ] Arabic RTL and English LTR both tested on real screens, at 390px and 1440px.
- [ ] Dark theme reached through `data-theme="dark"`, with every semantic role still readable.
- [ ] The product's accessibility gates run in its own CI, and their output is attached to the
      review.
- [ ] Version pinned to a tag or commit, and recorded in the product's changelog.

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `tsc` rejects a value as off-scale | `strictTokens` is working | use the nearest token, or add the value here with a decision record |
| Recipe classes render unstyled | the product's `include` globs miss the files, and `staticCss` was overridden | keep `staticCss` from the spread, or add the globs |
| Dark theme does nothing | the product used a class or media query instead of `data-theme` | set `data-theme="dark"` on the root element |
| Fonts fall back to system serif | `fonts.css` not imported, or the `woff2` files were not copied | import the CSS from the package; do not re-host the files elsewhere |
| `docx`/`pptx` export throws "office package not installed" | the core package does not ship the Office exporters | install `@tka-egypt/design-system-office` |
