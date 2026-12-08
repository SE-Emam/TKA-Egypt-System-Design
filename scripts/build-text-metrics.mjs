// Measures the shipped fonts and writes documents/src/text-metrics.json (DS-9).
//
// PPTX text used to be chunked by counting characters, which says nothing about whether the text
// fits its box. This script measures every character of the two product families in the actual
// `woff2` files with a real browser text engine, at two weights, and stores the advance widths.
// The renderers then measure text in points at runtime without a browser or a font parser.
//
//   node scripts/build-text-metrics.mjs           # write the artifact
//   node scripts/check-text-metrics.mjs           # fail if the fonts changed under it
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT = resolve(ROOT, "documents/src/text-metrics.json");
const FONTS = [
  { family: "Readex Pro", file: "fonts/readex-pro/ReadexPro.woff2", weights: [400, 700] },
  { family: "El Messiri", file: "fonts/el-messiri/ElMessiri.woff2", weights: [400, 700] },
];
const MEASURE_SIZE = 200;
const UNITS_PER_EM = 1000;

function charset() {
  const chars = [];
  for (let code = 0x20; code <= 0x7e; code += 1) chars.push(String.fromCodePoint(code));
  for (let code = 0x600; code <= 0x6ff; code += 1) chars.push(String.fromCodePoint(code));
  for (const code of [0x200c, 0x200d, 0x200e, 0x200f, 0x2066, 0x2067, 0x2068, 0x2069, 0xfb56, 0xfb7a, 0xfb8a, 0xfb8e, 0xfbfc]) chars.push(String.fromCodePoint(code));
  return chars;
}

export async function buildMetrics() {
  const faces = FONTS.map((font) => {
    const path = resolve(ROOT, font.file);
    if (!existsSync(path)) throw new Error("missing font file " + font.file);
    const data = readFileSync(path).toString("base64");
    return '@font-face{font-family:"' + font.family + '";src:url(data:font/woff2;base64,' + data + ') format("woff2");font-weight:200 700;font-display:block}';
  }).join("\n");

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent("<!doctype html><style>" + faces + "</style><body></body>");
    const result = await page.evaluate(async ({ fonts, chars, size, unitsPerEm }) => {
      await document.fonts.ready;
      for (const font of fonts) for (const weight of font.weights) await document.fonts.load(weight + " " + size + "px '" + font.family + "'");
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      const families = {};
      for (const font of fonts) {
        families[font.family] = {};
        for (const weight of font.weights) {
          context.font = weight + " " + size + "px '" + font.family + "'";
          const advances = {};
          for (const char of chars) {
            const width = context.measureText(char).width;
            advances[char] = Math.round((width / size) * unitsPerEm);
          }
          const fallback = Math.round((context.measureText("م").width / size) * unitsPerEm);
          families[font.family][String(weight)] = { advances, fallback };
        }
      }
      return families;
    }, { fonts: FONTS.map((f) => ({ family: f.family, weights: f.weights })), chars: charset(), size: MEASURE_SIZE, unitsPerEm: UNITS_PER_EM });
    return {
      unitsPerEm: UNITS_PER_EM,
      measuredWith: "chromium canvas measureText at " + MEASURE_SIZE + "px",
      fonts: Object.fromEntries(FONTS.map((font) => [font.family, createHash("sha256").update(readFileSync(resolve(ROOT, font.file))).digest("hex").slice(0, 16)])),
      families: result,
    };
  } finally {
    await browser.close();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const artifact = await buildMetrics();
  writeFileSync(OUTPUT, JSON.stringify(artifact, null, 1) + "\n");
  const characters = Object.values(artifact.families).reduce((total, family) => total + Object.keys(Object.values(family)[0].advances).length, 0);
  console.log(JSON.stringify({ status: "MEASURED", output: OUTPUT, families: Object.keys(artifact.families), characters }, null, 2));
}
