// Builds the token artifact every consumer reads (DS-5).
//
//   tokens.css   the token layer exactly as `panda cssgen --splitting` emits it
//   tokens.json  the same tokens as data: primitives, semantic roles resolved per mode,
//                and the system scales (spacing, radii, shadows, durations, z-index,
//                breakpoints) with their CSS variable names
//
// The showcase, the document renderers and the MCP server read these files and never parse
// panda.config.ts, so reformatting or reorganising the config cannot break an export.
// `npm run tokens:check` re-runs this script and fails if the committed artifact is stale.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const packageJson = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));

const GROUPS = [
  "colors",
  "fonts",
  "fontSizes",
  "fontWeights",
  "lineHeights",
  "borderWidths",
  "sizes",
  "radii",
  "spacing",
  "shadows",
  "durations",
  "zIndex",
];

export async function buildTokens({ root = ROOT } = {}) {
  const panda = join(root, "node_modules/.bin/panda");
  if (!existsSync(panda)) throw new Error("panda is not installed; run npm install first");
  const generated = spawnSync(panda, ["cssgen", "--splitting"], { cwd: root, encoding: "utf8" });
  if (generated.status !== 0) throw new Error("panda cssgen failed:\n" + generated.stdout + generated.stderr);
  const tokenCssPath = join(root, "styled-system/styles/tokens.css");
  if (!existsSync(tokenCssPath)) throw new Error("panda cssgen did not emit styled-system/styles/tokens.css");
  const tokenCss = readFileSync(tokenCssPath, "utf8");
  if (!tokenCss.includes("--colors-brand-500")) throw new Error("token CSS is missing the brand anchor variable");

  const config = (await import(pathToFileURL(join(root, "panda.config.ts")).href)).default;
  const presetTheme = config.presets?.[0]?.theme ?? {};
  const extend = config.theme?.extend ?? {};
  const extendTokens = extend.tokens ?? {};
  const semanticColors = extend.semanticTokens?.colors ?? {};

  // Preset tokens first, then the system's own groups on top (deep, one level per group).
  const rawTokens = {};
  for (const group of GROUPS) {
    const merged = { ...(presetTheme.tokens?.[group] ?? {}), ...(extendTokens[group] ?? {}) };
    rawTokens[group] = merged;
  }

  function lookupPrimitive(reference) {
    if (typeof reference === "string" && !reference.startsWith("{")) return reference; // literal value (e.g. the scrim's rgba)
    const match = /^\{colors\.([a-zA-Z0-9]+)\.([a-zA-Z0-9]+)\}$/.exec(reference);
    if (!match) throw new Error("unsupported token reference in semantic colours: " + reference);
    const entry = rawTokens.colors[match[1]]?.[match[2]];
    if (!entry?.value) throw new Error("semantic colour references a missing primitive: " + reference);
    return String(entry.value).toUpperCase();
  }

  function flat(group) {
    const out = {};
    for (const [key, entry] of Object.entries(rawTokens[group] ?? {})) {
      if (!entry || typeof entry !== "object") continue;
      if (typeof entry.value === "string") {
        out[key] = entry.value;
        continue;
      }
      // A palette: the entry is a map of shades, each with its own { value }.
      for (const [shade, leaf] of Object.entries(entry)) {
        if (leaf && typeof leaf === "object" && typeof leaf.value === "string") out[key + "." + shade] = leaf.value;
      }
    }
    return out;
  }

  const colors = flat("colors");
  const semantic = {};
  for (const [name, entry] of Object.entries(semanticColors)) {
    const value = entry?.value;
    if (typeof value === "string") semantic[name] = { light: lookupPrimitive(value), dark: lookupPrimitive(value) };
    else if (value && typeof value === "object" && typeof value.base === "string") {
      semantic[name] = {
        light: lookupPrimitive(value.base),
        dark: lookupPrimitive(value._dark ?? value.base),
      };
    }
  }
  if (colors["brand.500"] !== "#0846ED" || colors["accent.500"] !== "#FEB700") {
    throw new Error("canonical TKA anchors changed: brand.500 must be #0846ED and accent.500 must be #FEB700");
  }

  const artifact = {
    generatedBy: "scripts/build-tokens.mjs",
    source: "panda.config.ts",
    packageVersion: packageJson.version,
    colors: sortKeys(colors),
    semantic: sortKeys(semantic),
    fonts: sortKeys(flat("fonts")),
    fontSizes: sortKeys(flat("fontSizes")),
    fontWeights: sortKeys(flat("fontWeights")),
    lineHeights: sortKeys(flat("lineHeights")),
    borderWidths: sortKeys(flat("borderWidths")),
    sizes: sortKeys(flat("sizes")),
    radii: sortKeys(flat("radii")),
    spacing: sortKeys(flat("spacing")),
    shadows: sortKeys(flat("shadows")),
    durations: sortKeys(flat("durations")),
    zIndex: sortKeys(flat("zIndex")),
    breakpoints: sortKeys({ ...(presetTheme.breakpoints ?? {}) }),
    css: { path: "tokens.css", sha256: createHash("sha256").update(tokenCss).digest("hex") },
  };

  // The artifact must describe the CSS Panda actually emitted, not a parallel reading of it.
  for (const value of Object.values(artifact.colors)) {
    if (/^#[0-9a-f]{6}$/i.test(value) && !tokenCss.includes(value.toUpperCase()) && !tokenCss.includes(value.toLowerCase())) {
      throw new Error("token CSS does not contain palette value " + value + "; the artifact and Panda disagree");
    }
  }
  return { artifact, tokenCss };
}

function sortKeys(object) {
  return Object.fromEntries(Object.entries(object).sort(([a], [b]) => a.localeCompare(b)));
}

function write(root, { artifact, tokenCss }) {
  writeFileSync(join(root, "tokens.css"), tokenCss);
  writeFileSync(join(root, "tokens.json"), JSON.stringify(artifact, null, 2) + "\n");
  return { css: join(root, "tokens.css"), json: join(root, "tokens.json") };
}

const invokedDirectly = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) {
  const built = await buildTokens();
  const written = write(ROOT, built);
  mkdirSync(dirname(written.json), { recursive: true });
  console.log(
    JSON.stringify(
      {
        status: "BUILT",
        tokens: written.json,
        css: written.css,
        colors: Object.keys(built.artifact.colors).length,
        semantic: Object.keys(built.artifact.semantic).length,
        spacing: Object.keys(built.artifact.spacing).length,
        breakpoints: built.artifact.breakpoints,
      },
      null,
      2,
    ),
  );
}
