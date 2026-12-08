import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { FORMATS, extractDesignTokens, loadProfile, renderDocument, inspectOfficePackage, validateDocument } from "../documents/src/renderers.mjs";

const fixture = JSON.parse(readFileSync(new URL("../documents/examples/acceptance-sample.json", import.meta.url), "utf8"));
const tokens = extractDesignTokens();
const textFormats = new Set(["markdown", "html"]);

test("canonical TKA identity is read from the generated token artifact, not a parallel palette", () => {
  assert.equal(tokens.source, "tokens.json");
  assert.equal(tokens.artifact.source, "panda.config.ts");
  assert.equal(tokens.colors.brand500, "#0846ED");
  assert.equal(tokens.colors.accent500, "#FEB700");
  assert.equal(tokens.fontName, "Readex Pro");
});

test("explicit profile protects both brand anchors and declares the five output formats", () => {
  const profile = loadProfile("tka-default");
  assert.deepEqual(new Set(profile.brand.protectedAnchors), new Set(["brand.500", "accent.500"]));
  assert.equal(profile.brand.allowAnchorOverrides, false);
  assert.equal(profile.brand.tokenSource, "panda.config.ts");
  assert.deepEqual(new Set(profile.documentDefaults.formats), new Set(FORMATS));
  assert.throws(() => loadProfile("no-such-profile"), /does not exist/);
  assert.throws(() => loadProfile("../panda.config"), /lowercase slug/);
});

test("document validation rejects unknown fields and malformed tables", () => {
  assert.throws(() => validateDocument({ ...fixture, unapprovedColor: "#ff00ff" }), /additional properties|unsupported field/);
  assert.throws(() => validateDocument({ ...fixture, direction: "sideways" }), /direction/);
  assert.throws(() => validateDocument({ ...fixture, language: "ar!" }), /schema/);
  const emptyHeader = structuredClone(fixture);
  emptyHeader.sections[0].table.headers[0] = "";
  assert.throws(() => validateDocument(emptyHeader), /schema/);
  const malformed = structuredClone(fixture);
  malformed.sections[0].table.rows.push(["too", "few"]);
  assert.throws(() => validateDocument(malformed), /matching the header width/);
  const malformedSection = structuredClone(fixture);
  malformedSection.sections[0].untrackedBrandColor = "#112233";
  assert.throws(() => validateDocument(malformedSection), /additional properties|unsupported field/);
});

test("Markdown renderer preserves RTL metadata, headings, bullets, code and tables", async () => {
  const output = await renderDocument(fixture, "markdown");
  assert.equal(typeof output, "string");
  assert.match(output, /قبول نظام مستندات TKA/);
  assert.match(output, /> TKA Egypt · ar · RTL/);
  assert.match(output, new RegExp(String.fromCharCode(96).repeat(3)));
  assert.match(output, /\| البوابة \| الدليل \| الحالة \|/);
  assert.match(output, /Panda CSS/);
});

test("HTML renderer escapes untrusted content and injects the canonical token values", async () => {
  const malicious = structuredClone(fixture);
  malicious.sections[0].paragraphs.push('<script>alert("xss")</script> & "quoted"');
  const output = await renderDocument(malicious, "html");
  assert.equal(typeof output, "string");
  assert.match(output, /<html lang="ar" dir="rtl">/);
  assert.match(output, /--tka-brand-blue:#0846ED/);
  assert.match(output, /--tka-brand-yellow:#FEB700/);
  assert.match(output, /&lt;script&gt;alert\(&quot;xss&quot;\)&lt;\/script&gt;/);
  assert.doesNotMatch(output, /<script>alert/);
  assert.match(output, /scope="col"/);
  assert.match(output, /@media print/);
});

test("LTR documents remain supported without changing the canonical TKA identity", async () => {
  const ltr = { ...fixture, title: "TKA LTR Acceptance", language: "en", direction: "ltr" };
  const markdown = await renderDocument(ltr, "markdown");
  const html = await renderDocument(ltr, "html");
  assert.match(markdown, /> TKA Egypt · en · LTR/);
  assert.match(html, /<html lang="en" dir="ltr">/);
  assert.match(html, /--tka-brand-blue:#0846ED/);
  assert.doesNotMatch(html, /--tka-brand-blue:#0055AA/);
});

test("renderer refuses implicit profile changes and unsupported formats", async () => {
  await assert.rejects(() => renderDocument({ ...fixture, profile: "other-profile" }, "markdown"), /does not exist/);
  await assert.rejects(() => renderDocument(fixture, "rtf"), /unsupported format/);
});

test("all five exporters produce a real non-empty artifact with required structural evidence", async () => {
  for (const format of FORMATS) {
    const artifact = await renderDocument(fixture, format);
    assert.ok(artifact && (typeof artifact === "string" ? artifact.length : artifact.byteLength) > 100, format + " output should not be an empty placeholder");
    if (textFormats.has(format)) {
      assert.match(artifact, /قبول نظام مستندات TKA/);
      continue;
    }
    if (format === "docx") {
      const inspected = await inspectOfficePackage(artifact, format);
      assert.ok(inspected.entries > 5);
      assert.match(inspected.documentXml, /w:document/);
      // The title is split into directional runs, so the Arabic and the Latin fragment are
      // separate <w:t> elements by design.
      assert.match(inspected.documentXml, /قبول نظام مستندات/);
      assert.match(inspected.documentXml, />TKA</);
      continue;
    }
    if (format === "pptx") {
      const inspected = await inspectOfficePackage(artifact, format);
      assert.ok(inspected.entries > 5);
      assert.ok(inspected.slides >= 2, "cover and at least one content slide are expected");
      assert.ok(inspected.slides <= 8, "the acceptance fixture must not explode into one slide per paragraph");
      assert.match(inspected.presentationXml, /p:presentation/);
      assert.ok(inspected.slideXmls.some((xml) => xml.includes("<a:tbl")), "PPTX table must be a native Office table, not flattened pipe-delimited text");
      continue;
    }
    if (format === "pdf") {
      assert.equal(artifact.subarray(0, 5).toString("ascii"), "%PDF-");
      assert.ok(artifact.byteLength > 10000, "PDF must be a substantive generated artifact");
      continue;
    }
  }
});

test("canonical brand-anchor drift fails closed", async () => {
  // The renderers no longer parse panda.config.ts; they read tokens.json. A tampered artifact
  // (an anchor that is no longer the brand anchor) must be refused, not rendered.
  const { mkdtempSync, writeFileSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { loadTokenArtifact } = await import("../documents/src/tokens.mjs");
  const dir = mkdtempSync(join(tmpdir(), "tka-tokens-"));
  try {
    const artifact = JSON.parse(readFileSync(new URL("../tokens.json", import.meta.url), "utf8"));
    artifact.colors["brand.500"] = "#0055AA";
    writeFileSync(join(dir, "tokens.json"), JSON.stringify(artifact));
    assert.throws(() => loadTokenArtifact(dir), /canonical TKA anchors changed/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("design tokens expose canonical dark-surface and status colors for the showcase", () => {
  const tokens = extractDesignTokens();
  assert.equal(tokens.colors.brand300, "#8DAEFF");
  assert.equal(tokens.colors.neutral950, "#0E131B");
  assert.equal(tokens.colors.green50, "#E9F8EF");
  assert.equal(tokens.colors.amber50, "#FFF5D6");
  assert.equal(tokens.colors.red50, "#FFF0EF");
});

test("PPTX preserves code as a separate left-to-right code block", async () => {
  const artifact = await renderDocument(fixture, "pptx");
  const inspected = await inspectOfficePackage(artifact, "pptx");
  const codeSlide = inspected.slideXmls.find((xml) => xml.includes("console.log") || xml.includes("const brand"));
  assert.ok(codeSlide, "PPTX must preserve the fixture code block");
  assert.match(codeSlide, /Consolas/);
});

test("HTML headings use the canonical brand blue", async () => {
  const html = await renderDocument(fixture, "html");
  assert.match(html, /h1\{font-size:2rem;margin:\.2rem 0;color:var\(--tka-brand-blue\)\}/);
  assert.match(html, /h2\{[^}]*color:var\(--tka-brand-blue\)\}/);
});

test("DOCX code is split into shaded LTR monospace paragraphs", async () => {
  const artifact = await renderDocument(fixture, "docx");
  const inspected = await inspectOfficePackage(artifact, "docx");
  const xml = inspected.documentXml;
  const firstIndex = xml.indexOf("const brand");
  const secondIndex = xml.indexOf("console.log");
  assert.ok(firstIndex > 0 && secondIndex > firstIndex, "both code lines must be preserved in order");
  const paragraphAt = (index) => {
    const start = xml.lastIndexOf("<w:p", index);
    const end = xml.indexOf("</w:p>", index) + "</w:p>".length;
    return xml.slice(start, end);
  };
  const firstCodeParagraph = paragraphAt(firstIndex);
  const secondCodeParagraph = paragraphAt(secondIndex);
  assert.notEqual(firstCodeParagraph, secondCodeParagraph, "each code line must occupy its own paragraph");
  for (const codeParagraph of [firstCodeParagraph, secondCodeParagraph]) {
    assert.match(codeParagraph, /w:shd/);
    assert.match(codeParagraph, /Consolas/);
    assert.match(codeParagraph, /w:rtl w:val="false"/);
  }
  assert.match(secondCodeParagraph, /console\.log/);
});

// ---------------------------------------------------------------------------
// DS-9: richer content contract, bidi isolation, pagination, measured fitting
// ---------------------------------------------------------------------------
import { readFileSync as readFixture } from "node:fs";
const longReport = JSON.parse(readFixture(new URL("../documents/examples/long-report.json", import.meta.url), "utf8"));
const examplesDir = new URL("../documents/examples/", import.meta.url).pathname;

test("inline links and emphasis survive every text format", async () => {
  const markdown = await renderDocument(longReport, "markdown", { baseDir: examplesDir });
  assert.match(markdown, /\[دليل التكامل\]\(https:\/\/tka\.example\/integration\)/);
  assert.match(markdown, /\*\*اتساق بصري قابل للفحص\*\*/);
  assert.match(markdown, /\*strictTokens\*/);
  const html = await renderDocument(longReport, "html", { baseDir: examplesDir });
  assert.match(html, /<a href="https:\/\/tka\.example\/integration" rel="noopener noreferrer">/);
  assert.match(html, /<strong>اتساق بصري قابل للفحص<\/strong>/);
  assert.match(html, /<em><bdi dir="ltr">strictTokens<\/bdi><\/em>/);
  assert.match(html, /<h3>كيف تُقرأ الحالة<\/h3>/);
});

test("unsafe link schemes are refused instead of rendered", async () => {
  const bad = structuredClone(longReport);
  bad.sections[0].paragraphs[1] = [{ type: "link", text: "click", href: "javascript:alert(1)" }];
  assert.throws(() => validateDocument(bad), /not allowed in a document/);
});

test("URLs, phone numbers and codes inside Arabic text are directionally isolated", async () => {
  const html = await renderDocument(longReport, "html", { baseDir: examplesDir });
  assert.match(html, /<bdi dir="ltr">https:\/\/tka\.example\/report\/2026<\/bdi>/);
  assert.match(html, /<bdi dir="ltr">\+201091616307<\/bdi>/);
  assert.match(html, /<bdi dir="ltr">TKA-DS-09\.<\/bdi>/);
  const docx = await inspectOfficePackage(await renderDocument(longReport, "docx", { baseDir: examplesDir }), "docx");
  // Office formats mark the LTR fragment as its own run instead of inserting invisible markers.
  assert.match(docx.documentXml, /<w:rtl w:val="false"\/><\/w:rPr><w:t xml:space="preserve">\+201091616307<\/w:t>/);
  assert.ok(!docx.documentXml.includes("\u2068"), "DOCX must not carry FSI markers: they corrupt extracted text");
});

test("images are embedded in HTML, DOCX and PPTX from a local file", async () => {
  const html = await renderDocument(longReport, "html", { baseDir: examplesDir });
  assert.match(html, /<figure><img src="data:image\/png;base64,/);
  assert.match(html, /alt="مخطط من ثلاث مراحل/);
  assert.match(html, /<figcaption>المخطط توضيحي/);
  const docx = await inspectOfficePackage(await renderDocument(longReport, "docx", { baseDir: examplesDir }), "docx");
  assert.ok(docx.media.length >= 1, "DOCX must embed the image as a media part");
  const pptx = await inspectOfficePackage(await renderDocument(longReport, "pptx", { baseDir: examplesDir }), "pptx");
  assert.ok(pptx.media.length >= 1, "PPTX must embed the image as a media part");
});

test("a missing or remote image fails closed", async () => {
  const missing = structuredClone(longReport);
  missing.sections[2].images[0].src = "assets/does-not-exist.png";
  await assert.rejects(() => renderDocument(missing, "html", { baseDir: examplesDir }), /does not exist/);
  const remote = structuredClone(longReport);
  remote.sections[2].images[0].src = "https://tka.example/chart.png";
  await assert.rejects(() => renderDocument(remote, "html", { baseDir: examplesDir }), /must be a local path/);
  const noAlt = structuredClone(longReport);
  noAlt.sections[2].images[0].alt = " ";
  assert.throws(() => validateDocument(noAlt), /alt must describe the image/);
});

test("a long table paginates and repeats its header in DOCX", async () => {
  const docx = await inspectOfficePackage(await renderDocument(longReport, "docx", { baseDir: examplesDir }), "docx");
  assert.match(docx.documentXml, /<w:tblHeader/);
  assert.match(docx.documentXml, /بند-48/);
});

test("a long table splits across PPTX slides with a repeated header", async () => {
  const pptx = await inspectOfficePackage(await renderDocument(longReport, "pptx", { baseDir: examplesDir }), "pptx");
  const tableSlides = pptx.slideXmls.filter((xml) => xml.includes("<a:tbl"));
  assert.ok(tableSlides.length >= 2, "the 48-row table must continue onto another slide, got " + tableSlides.length);
  assert.ok(pptx.slides >= 6, "the long report must produce a real multi-slide deck, got " + pptx.slides);
});

test("PPTX text fitting is measured from the shipped font metrics, not counted in characters", async () => {
  const metrics = await import("../documents/src/metrics.mjs");
  const width = metrics.measureText("مراجعة مكوّن الواجهة", { fontSize: 18 });
  assert.ok(width > 100 && width < 400, "measured width should be plausible for 18pt Arabic, got " + width);
  const chunks = metrics.chunkToBox("ا".repeat(4000), { maxWidth: 800, maxHeight: 320, fontSize: 18 });
  assert.ok(chunks.length > 1, "4000 characters cannot fit one 320pt box");
  for (const chunk of chunks) {
    assert.ok(metrics.measuredHeight(chunk, { maxWidth: 800, fontSize: 18 }) <= 320, "every chunk must fit the box it is measured against");
  }
  assert.equal(metrics.metricsProvenance().fonts["Readex Pro"].length, 16);
});

test("a profile can restrict the allowed formats", async () => {
  const profile = loadProfile("html-only-example");
  assert.deepEqual(profile.documentDefaults.formats, ["html", "markdown"]);
  const htmlOnly = { ...fixture, profile: "html-only-example" };
  assert.equal(typeof (await renderDocument(htmlOnly, "html")), "string");
  await assert.rejects(() => renderDocument(htmlOnly, "docx"), /does not allow docx/);
});

test("the render gate says what to run when no browser is available", () => {
  const result = spawnSync(process.execPath, ["scripts/check-rendered-documents.mjs", ".test-artifacts/documents"], {
    cwd: fileURLToPath(new URL("..", import.meta.url)),
    encoding: "utf8",
    env: { ...process.env, TKA_FORCE_NO_BROWSER: "1" },
  });
  assert.notEqual(result.status, 0, "the gate must fail without a browser, not pass silently");
  const output = (result.stderr || "") + (result.stdout || "");
  assert.match(output, /npx playwright install chromium/, "the failure must name the command that fixes it");
  assert.doesNotMatch(output, /\n\s+at .*\.mjs:\d+:\d+/, "the failure must not surface as a bare stack trace");
});
