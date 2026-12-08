import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const manifest = JSON.parse(readFileSync(join(ROOT, "fonts/fonts.json"), "utf8"));
const css = readFileSync(join(ROOT, "fonts/fonts.css"), "utf8");
const artifact = JSON.parse(readFileSync(join(ROOT, "tokens.json"), "utf8"));

test("only the three product families are shipped, each as woff2 with its OFL text", () => {
  assert.deepEqual(manifest.families.map((family) => family.family).sort(), ["Amiri", "El Messiri", "Readex Pro"]);
  for (const family of manifest.families) {
    for (const file of family.files) {
      const path = join(ROOT, "fonts", file.path);
      assert.ok(existsSync(path), "missing font file " + file.path);
      const header = readFileSync(path).subarray(0, 4).toString("latin1");
      assert.equal(header, "wOF2", file.path + " is not a woff2 file");
    }
    const licence = readFileSync(join(ROOT, "fonts", family.licence), "utf8");
    assert.match(licence, /SIL OPEN FONT LICENSE Version 1\.1/i, family.licence + " must be the OFL text");
    assert.match(css, new RegExp('@font-face\\s*\\{\\s*font-family: "' + family.family + '"'), "no @font-face for " + family.family);
  }
  // Baloo Bhaijaan 2 is a marketing-only family and must not appear here.
  assert.ok(!JSON.stringify(manifest).includes("Baloo"));
});

test("fallbacks are metric-matched from real font metrics", () => {
  for (const family of manifest.families) {
    assert.match(family.fallback.sizeAdjust, /^\d+(\.\d+)?%$/, family.family + " size-adjust");
    assert.match(family.fallback.ascentOverride, /^\d+(\.\d+)?%$/, family.family + " ascent-override");
    assert.match(css, new RegExp('font-family: "' + family.fallback.family + '"'), "no fallback face for " + family.family);
    assert.ok(css.includes("size-adjust: " + family.fallback.sizeAdjust), "css and manifest disagree on " + family.family + " size-adjust");
    assert.ok(css.includes("ascent-override: " + family.fallback.ascentOverride), "css and manifest disagree on " + family.family + " ascent-override");
  }
});

test("the font tokens name the self-hosted family first and the fallback second", () => {
  assert.match(artifact.fonts.body, /^"Readex Pro", "Readex Pro Fallback"/);
  assert.match(artifact.fonts.heading, /^"Readex Pro", "Readex Pro Fallback"/);
  assert.match(artifact.fonts.display, /^"El Messiri", "El Messiri Fallback"/);
  assert.match(artifact.fonts.quote, /^"Amiri", "Amiri Fallback"/);
});

test("the showcase ships the font files and the HTML export embeds them", async () => {
  const showcase = readFileSync(join(ROOT, "site/index.html"), "utf8");
  assert.match(showcase, /@font-face\s*\{\s*font-family: "Readex Pro"/);
  assert.match(showcase, /url\("fonts\/readex-pro\/ReadexPro\.woff2"\)/);
  assert.ok(existsSync(join(ROOT, "site/fonts/readex-pro/ReadexPro.woff2")), "the showcase does not copy the font files");

  const { renderHtml, extractDesignTokens } = await import("../documents/src/renderers.mjs");
  const doc = JSON.parse(readFileSync(join(ROOT, "documents/examples/acceptance-sample.json"), "utf8"));
  const html = renderHtml(doc, extractDesignTokens());
  assert.ok(html.includes("data:font/woff2;base64,"), "the HTML export does not embed the fonts");
  assert.match(html, /font-family:"Readex Pro"/);
  assert.match(html, /font-family:"El Messiri"/);
});
