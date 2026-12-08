# Minimal example app

The smallest product-shaped consumer of this design system, and the one
`tests/example-app.test.mjs` builds on every `npm run check`.

It shows the three things a product actually has to get right:

1. **Compose the preset, do not copy it.** `panda.config.ts` spreads `tkaSystem` from the
   package, so `strictTokens`, the narrowed scales, the `dark` condition and the recipe
   `staticCss` come across unchanged. The only product-specific setting is `include`.
2. **Use recipes.** A `tka-button` (primary) and a `tka-alert` (warning), both with their
   documented variant classes. No colour, spacing or radius value appears in this app.
3. **Switch theme through the system's condition.** `data-theme="dark"` on the root element flips
   every semantic role; nothing else changes.

```sh
node examples/minimal-app/build.mjs   # or: npm run example:build
open examples/minimal-app/dist/index.html
```

The build inlines the generated token and recipe CSS and links the self-hosted fonts by relative
path, so the page opens straight from disk with no server and no network.
