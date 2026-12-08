// Reads the generated token artifact (DS-5).
//
// Everything downstream - the document renderers, the showcase build, the MCP server -
// reads tokens.json / tokens.css. Nothing parses panda.config.ts, so a reformat of the
// config cannot break an export; the only thing that can change the artifact is
// `npm run tokens:build`, and `npm run tokens:check` fails when it is stale.
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

let cached = null;

/** The whole artifact, validated. Throws when the file is missing or has lost an anchor. */
export function loadTokenArtifact(root = ROOT) {
  const path = resolve(root, "tokens.json");
  const raw = readFileSync(path, "utf8");
  if (cached && cached.path === path && cached.raw === raw) return cached.artifact;
  let artifact;
  try {
    artifact = JSON.parse(raw);
  } catch (error) {
    throw new Error("TKA token artifact is not valid JSON (" + path + "): " + error.message);
  }
  if (artifact.source !== "panda.config.ts") throw new Error("TKA token artifact does not name panda.config.ts as its source");
  if (artifact.colors?.["brand.500"] !== "#0846ED" || artifact.colors?.["accent.500"] !== "#FEB700") {
    throw new Error("canonical TKA anchors changed: brand.500 must be #0846ED and accent.500 must be #FEB700");
  }
  if (!artifact.semantic?.actionPrimary || !artifact.fonts?.body) {
    throw new Error("TKA token artifact is incomplete: semantic roles and font stacks are required");
  }
  cached = { path, raw, artifact };
  return artifact;
}

/** Palette values in the flat shape the renderers and the showcase used before the artifact existed. */
const LEGACY = {
  brand300: "brand.300",
  brand500: "brand.500",
  accent500: "accent.500",
  neutral0: "neutral.0",
  neutral50: "neutral.50",
  neutral100: "neutral.100",
  neutral200: "neutral.200",
  neutral300: "neutral.300",
  neutral600: "neutral.600",
  neutral700: "neutral.700",
  neutral800: "neutral.800",
  neutral900: "neutral.900",
  neutral950: "neutral.950",
  green50: "green.50",
  green200: "green.200",
  green700: "green.700",
  green900: "green.900",
  amber50: "amber.50",
  amber200: "amber.200",
  amber800: "amber.800",
  amber950: "amber.950",
  red50: "red.50",
  red200: "red.200",
  red700: "red.700",
  red900: "red.900",
};

export function legacyPalette(artifact) {
  const out = {};
  for (const [key, token] of Object.entries(LEGACY)) {
    const value = artifact.colors[token];
    if (!value) throw new Error("TKA token artifact is missing palette token " + token);
    out[key] = value.toUpperCase();
  }
  return out;
}

/** First family in a font stack, e.g. `"Readex Pro", ...` -> Readex Pro. */
export function primaryFamily(stack) {
  const match = /"([^"]+)"/.exec(String(stack));
  if (!match) throw new Error("font stack does not name a family: " + stack);
  return match[1];
}
