// Text measurement for the Office exporters (DS-9).
//
// The advance widths come from documents/src/text-metrics.json, measured from the shipped
// `woff2` files with a real text engine (scripts/build-text-metrics.mjs). Measuring lets the PPTX
// exporter decide how much text fits a box instead of counting characters and hoping.
import { readFileSync } from "node:fs";

const ARTIFACT = JSON.parse(readFileSync(new URL("./text-metrics.json", import.meta.url), "utf8"));
export const DEFAULT_FAMILY = "Readex Pro";

function table(family, weight) {
  return ARTIFACT.families[family]?.[String(weight)] ?? ARTIFACT.families[DEFAULT_FAMILY]["400"];
}

/** Width of a single line of text, in the same units as `fontSize` (points). */
export function measureText(text, { family = DEFAULT_FAMILY, weight = 400, fontSize = 16 } = {}) {
  const metrics = table(family, weight);
  let units = 0;
  for (const character of String(text)) units += metrics.advances[character] ?? metrics.fallback;
  return (units / ARTIFACT.unitsPerEm) * fontSize;
}

/** Greedy word wrap by measured width. Words longer than the line are broken by character. */
export function wrapText(text, { maxWidth, family = DEFAULT_FAMILY, weight = 400, fontSize = 16 } = {}) {
  const lines = [];
  for (const paragraph of String(text).split("\n")) {
    if (paragraph.trim().length === 0) { lines.push(""); continue; }
    let current = "";
    for (const word of paragraph.split(/\s+/)) {
      const candidate = current ? current + " " + word : word;
      if (measureText(candidate, { family, weight, fontSize }) <= maxWidth) { current = candidate; continue; }
      if (current) lines.push(current);
      if (measureText(word, { family, weight, fontSize }) <= maxWidth) { current = word; continue; }
      let piece = "";
      for (const character of word) {
        if (piece && measureText(piece + character, { family, weight, fontSize }) > maxWidth) { lines.push(piece); piece = character; }
        else piece += character;
      }
      current = piece;
    }
    lines.push(current);
  }
  return lines;
}

/** Lines that fit a box, plus whether anything was left over. */
export function fitText(text, { maxWidth, maxHeight, fontSize = 18, lineHeight = 1.35, family = DEFAULT_FAMILY, weight = 400 } = {}) {
  const lines = wrapText(text, { maxWidth, family, weight, fontSize });
  const perLine = fontSize * lineHeight;
  const capacity = Math.max(1, Math.floor(maxHeight / perLine));
  return { lines: lines.slice(0, capacity), overflow: lines.length > capacity, height: Math.min(lines.length, capacity) * perLine, capacity };
}

/**
 * Splits text into as many chunks as it takes for each to fit the box, breaking at line
 * boundaries measured against the real font. Every chunk is guaranteed to fit.
 */
export function chunkToBox(text, options = {}) {
  const { maxWidth, maxHeight, fontSize = 18, lineHeight = 1.35, family = DEFAULT_FAMILY, weight = 400 } = options;
  const perLine = fontSize * lineHeight;
  const capacity = Math.max(1, Math.floor(maxHeight / perLine));
  const lines = wrapText(text, { maxWidth, family, weight, fontSize });
  const chunks = [];
  for (let index = 0; index < lines.length; index += capacity) {
    const slice = lines.slice(index, index + capacity);
    chunks.push(slice.join("\n").replace(/\n+$/, ""));
  }
  return chunks.length ? chunks : [""];
}

/** Measured height of text in a box, used by the acceptance checks. */
export function measuredHeight(text, options = {}) {
  const { maxWidth, fontSize = 18, lineHeight = 1.35, family = DEFAULT_FAMILY, weight = 400 } = options;
  return wrapText(text, { maxWidth, family, weight, fontSize }).length * fontSize * lineHeight;
}

export function metricsProvenance() {
  return { unitsPerEm: ARTIFACT.unitsPerEm, measuredWith: ARTIFACT.measuredWith, fonts: ARTIFACT.fonts };
}
