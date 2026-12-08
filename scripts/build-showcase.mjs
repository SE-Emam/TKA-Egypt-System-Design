// Builds the showcase (site/index.html) from the generated token artifact and the pinned
// icon set. Nothing here reads panda.config.ts: the page gets the same tokens.css and
// generated CSS the package ships, plus the self-hosted fonts, so what the browser
// renders is what a consumer gets.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadTokenArtifact, ROOT } from "../documents/src/tokens.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const ICON_PACKAGE = "lucide-static";
const ICON_VERSION = JSON.parse(readFileSync(resolve(ROOT, "node_modules", ICON_PACKAGE, "package.json"), "utf8")).version;
const ICONS = ["arrow-right", "chevron-down", "circle-alert", "circle-check", "download", "info", "search", "triangle-alert", "x"];

function iconSymbols() {
  const symbols = ICONS.map((name) => {
    const path = resolve(ROOT, "node_modules", ICON_PACKAGE, "icons", name + ".svg");
    if (!existsSync(path)) throw new Error("pinned icon is missing from " + ICON_PACKAGE + ": " + name);
    const svg = readFileSync(path, "utf8");
    const inner = svg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>[\s\S]*$/, "").trim();
    return (
      '<symbol id="icon-' + name + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round">' + inner + "</symbol>"
    );
  });
  return (
    '<svg aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden">' +
    symbols.join("") +
    "</svg>"
  );
}

function cssVariable(group, name) {
  const kebab = (value) => value.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
  const groupVariable = { zIndex: "z-index", fontSizes: "font-sizes", lineHeights: "line-heights" }[group] ?? group;
  return "--" + groupVariable + "-" + kebab(name);
}

function rows(artifact) {
  const swatch = (hex) => '<span class="swatch" style="background:' + hex + '"></span>';
  const anchor = ["brand.500", "accent.500", "neutral.0", "neutral.200"];
  const anchors = anchor
    .map((token) => {
      const value = artifact.colors[token];
      return "<tr><th scope=\"row\"><code>" + token + "</code></th><td>" + swatch(value) + " " + value + "</td><td><code>--colors-" + token.replace(".", "-") + "</code></td></tr>";
    })
    .join("");
  const semanticNames = [
    "canvas", "surface", "foreground", "foregroundMuted", "border", "borderStrong",
    "actionPrimary", "onActionPrimary", "link", "accent", "onAccent",
    "success", "warning", "danger", "tooltipSurface", "onTooltip",
    "badgeNeutralSurface", "onBadgeNeutral", "badgeBrandSurface", "onBadgeBrand",
  ];
  const semantic = semanticNames
    .map((name) => {
      const role = artifact.semantic[name];
      if (!role) throw new Error("showcase expects semantic role " + name + " in tokens.json");
      return "<tr><th scope=\"row\"><code>" + name + "</code></th><td>" + swatch(role.light) + " " + role.light + "</td><td>" + swatch(role.dark) + " " + role.dark + "</td></tr>";
    })
    .join("");
  const spacing = Object.entries(artifact.spacing)
    .map(([name, value]) => "<tr><th scope=\"row\">" + name + "</th><td>" + value + "</td><td><code>" + cssVariable("spacing", name) + "</code></td></tr>")
    .join("");
  const scale = [
    ...Object.entries(artifact.shadows).map(([name, value]) => ["shadows", name, value]),
    ...Object.entries(artifact.durations).map(([name, value]) => ["durations", name, value]),
    ...Object.entries(artifact.zIndex).map(([name, value]) => ["zIndex", name, value]),
    ...Object.entries(artifact.breakpoints).map(([name, value]) => ["breakpoints", name, value]),
  ]
    .map(([group, name, value]) => "<tr><th scope=\"row\"><code>" + cssVariable(group, name) + "</code></th><td>" + name + "</td><td>" + value + "</td></tr>")
    .join("");
  return { anchors, semantic, spacing, scale };
}

export function buildShowcase({ root = ROOT } = {}) {
  const artifact = loadTokenArtifact(root);
  const template = readFileSync(resolve(here, "../showcase/index.template.html"), "utf8");
  const fontsCss = readFileSync(resolve(root, "fonts/fonts.css"), "utf8").replace(/url\("(?!data:)/g, 'url("fonts/');
  const stylesDir = resolve(root, "styled-system/styles");
  if (!existsSync(stylesDir)) throw new Error("styled-system/styles is missing; run npm run panda:codegen first");
  // `panda cssgen --splitting` writes one file per layer and one per recipe, which is what lets
  // this page embed the exact CSS the package ships instead of a second, hand-written copy.
  const layerOrder = ["reset.css", "tokens.css", "global.css", "utilities.css"];
  const layers = layerOrder
    .filter((file) => existsSync(resolve(stylesDir, file)))
    .map((file) => readFileSync(resolve(stylesDir, file), "utf8"));
  const recipeDir = resolve(stylesDir, "recipes");
  const recipeCss = existsSync(recipeDir)
    ? readdirSync(recipeDir)
        .filter((file) => file.endsWith(".css"))
        .sort()
        .map((file) => readFileSync(resolve(recipeDir, file), "utf8"))
        .join("\n")
    : "";
  const generatedCss = layers.join("\n") + "\n" + recipeCss;
  if (!generatedCss.includes(".tka-button") || !generatedCss.includes("var(--colors-canvas)")) {
    throw new Error("generated CSS is missing the recipe or global layer; the showcase would render unstyled controls");
  }
  const tokenCss = readFileSync(resolve(root, artifact.css.path), "utf8");
  const table = rows(artifact);

  let html = template
    .replace("/*__FONTS_CSS__*/", () => fontsCss)
    .replace("/*__GENERATED_CSS__*/", () => tokenCss + "\n" + generatedCss)
    .replace("<!--__ICON_SPRITE__-->", () => iconSymbols())
    .replace("__ANCHOR_ROWS__", () => table.anchors)
    .replace("__SEMANTIC_ROWS__", () => table.semantic)
    .replace("__SPACING_ROWS__", () => table.spacing)
    .replace("__SCALE_ROWS__", () => table.scale);

  const unresolved = html.match(/__[A-Z0-9_]+__/g);
  if (unresolved) throw new Error("Unresolved showcase placeholders: " + [...new Set(unresolved)].join(", "));
  for (const needle of ["var(--colors-brand-500)", 'data-theme="dark"', "tka-button--variant_primary", "tka-dialog__panel", 'id="icon-chevron-down"']) {
    if (!html.includes(needle)) throw new Error("Showcase is missing canonical output: " + needle);
  }
  // No palette of its own: the page template may only use token variables, and the token
  // tables it documents are generated from the artifact (so their hexes are evidence, not a
  // second palette). Scan the template itself, before any generated value is substituted.
  const rawHexes = (template.match(/#[0-9a-fA-F]{6}\b/g) || []).filter((hex) => !["#0846ED", "#FEB700"].includes(hex.toUpperCase()));
  if (rawHexes.length) throw new Error("Showcase template contains raw colour values: " + [...new Set(rawHexes)].join(", "));

  const outputDir = resolve(root, "site");
  mkdirSync(outputDir, { recursive: true });
  cpSync(resolve(root, "fonts"), resolve(outputDir, "fonts"), { recursive: true });
  writeFileSync(resolve(outputDir, "index.html"), html);
  return {
    status: "BUILT",
    output: resolve(outputDir, "index.html"),
    tokenSource: "tokens.json",
    tokenArtifactVersion: artifact.packageVersion,
    icons: { package: ICON_PACKAGE, version: ICON_VERSION, count: ICONS.length },
    bytes: Buffer.byteLength(html),
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(buildShowcase(), null, 2));
}
