// Core document renderers: validation, Markdown and HTML.
//
// DOCX, PDF and PPTX live in the separate office package (documents/office) so a product that
// only needs Markdown or HTML does not install `docx`, `pptxgenjs` or `jszip`. `renderDocument`
// dispatches to them and fails with a clear message when the office package is not present.
import { existsSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020 from "ajv/dist/2020.js";
import { loadTokenArtifact, legacyPalette, primaryFamily } from "./tokens.mjs";
import { normalizeInline, inlineText, isolateHtml, safeHref } from "./inline.mjs";
import { toBlocks, normalizeTable, SECTION_FIELDS, SUBSECTION_FIELDS, CONTENT_KEYS } from "./blocks.mjs";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const PROFILE_DIR = resolve(ROOT, "documents/profiles");
export const FORMATS = Object.freeze(["docx", "pdf", "markdown", "html", "pptx"]);
export const CORE_FORMATS = Object.freeze(["markdown", "html"]);
export const OFFICE_FORMATS = Object.freeze(["docx", "pdf", "pptx"]);

const ajv = new Ajv2020({ allErrors: true, strict: false });
const documentSchema = JSON.parse(readFileSync(resolve(ROOT, "documents/schemas/document.schema.json"), "utf8"));
const profileSchema = JSON.parse(readFileSync(resolve(ROOT, "documents/schemas/project-profile.schema.json"), "utf8"));
const validateDocumentSchema = ajv.compile(documentSchema);
const validateProfileSchema = ajv.compile(profileSchema);

function fail(message) {
  throw new Error("TKA Document System: " + message);
}

export function extractDesignTokens() {
  const artifact = loadTokenArtifact();
  return {
    colors: legacyPalette(artifact),
    fontName: primaryFamily(artifact.fonts.body),
    displayFont: primaryFamily(artifact.fonts.display),
    fonts: artifact.fonts,
    semantic: artifact.semantic,
    spacing: artifact.spacing,
    source: "tokens.json",
    artifact,
  };
}

// The HTML export is a single file, so the two families it actually sets are embedded: no network
// fetch, no system fallback on the display line, and the document opens correctly from a mail
// attachment. Amiri is deliberately absent: quotations are not part of the document content
// contract, so its large glyph set stays out of the file.
const EMBEDDED_FONTS = [
  { family: "Readex Pro", file: "readex-pro/ReadexPro.woff2", weight: "200 700" },
  { family: "El Messiri", file: "el-messiri/ElMessiri.woff2", weight: "400 700" },
];
let embeddedFontCssCache = null;
function embeddedFontCss() {
  if (embeddedFontCssCache) return embeddedFontCssCache;
  const faces = [];
  for (const face of EMBEDDED_FONTS) {
    const path = resolve(ROOT, "fonts", face.file);
    if (!existsSync(path)) fail("the self-hosted font " + face.file + " is missing from fonts/");
    const data = readFileSync(path).toString("base64");
    faces.push(
      '@font-face{font-family:"' + face.family + '";src:url(data:font/woff2;base64,' + data +
        ') format("woff2");font-weight:' + face.weight + ";font-style:normal;font-display:swap}",
    );
  }
  embeddedFontCssCache = faces.join("\n");
  return embeddedFontCssCache;
}

export function loadProfile(profileId = "tka-default") {
  if (typeof profileId !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(profileId)) {
    fail("profile id must be a lowercase slug");
  }
  const file = resolve(PROFILE_DIR, profileId + ".json");
  const relativeProfilePath = relative(PROFILE_DIR, file);
  if (relativeProfilePath.startsWith("..") || isAbsolute(relativeProfilePath) || !existsSync(file)) {
    fail("profile " + profileId + " does not exist; no implicit identity fallback is allowed");
  }
  const profile = JSON.parse(readFileSync(file, "utf8"));
  if (!validateProfileSchema(profile)) fail("profile " + profileId + " does not satisfy project-profile schema: " + ajv.errorsText(validateProfileSchema.errors, { separator: "; " }));
  if (profile.id !== profileId) fail("profile file/id mismatch for " + profileId);
  if (profile.brand?.tokenSource !== "panda.config.ts" || profile.brand?.allowAnchorOverrides !== false) {
    fail("profile " + profileId + " changes or bypasses the canonical token source");
  }
  for (const token of ["brand.500", "accent.500"]) {
    if (!profile.brand?.protectedAnchors?.includes(token)) fail("profile " + profileId + " does not protect " + token);
  }
  const formats = profile.documentDefaults?.formats;
  if (!Array.isArray(formats) || formats.length < 1) fail("profile " + profileId + " must allow at least one output format");
  for (const format of formats) if (!FORMATS.includes(format)) fail("profile " + profileId + " allows an unknown format: " + format);
  return profile;
}

const DOC_FIELDS = new Set(["title", "description", "language", "direction", "profile", "sections"]);
function onlyKeys(value, keys, label) {
  for (const key of Object.keys(value)) if (!keys.has(key)) fail(label + " has unsupported field " + key);
}
function nonEmptyText(value, label) {
  if (typeof value !== "string" || value.trim().length === 0) fail(label + " must be a non-empty string");
}

function validateContainer(container, label, allowedFields) {
  onlyKeys(container, allowedFields, label);
  if (!CONTENT_KEYS.some((key) => container[key] !== undefined)) {
    fail(label + " must contain paragraphs, bullets, code, a table, or images");
  }
  if (container.paragraphs !== undefined) {
    if (!Array.isArray(container.paragraphs) || container.paragraphs.length === 0) fail(label + ".paragraphs must be a non-empty array");
    container.paragraphs.forEach((value, index) => normalizeInline(value, label + ".paragraphs[" + index + "]"));
  }
  if (container.bullets !== undefined) {
    if (!Array.isArray(container.bullets) || container.bullets.length === 0) fail(label + ".bullets must be a non-empty array");
    container.bullets.forEach((value, index) => normalizeInline(value, label + ".bullets[" + index + "]"));
  }
  if (container.code !== undefined && (typeof container.code !== "string" || container.code.trim().length === 0)) {
    fail(label + ".code must be a non-empty string");
  }
  if (container.table !== undefined) normalizeTable(container.table, label);
  if (container.images !== undefined) {
    if (!Array.isArray(container.images) || container.images.length === 0) fail(label + ".images must be a non-empty array");
    container.images.forEach((node, index) => {
      if (!node || typeof node !== "object" || Array.isArray(node)) fail(label + ".images[" + index + "] must be an object");
      for (const key of Object.keys(node)) if (!["src", "alt", "caption"].includes(key)) fail(label + ".images[" + index + "] has unsupported field " + key);
      if (typeof node.src !== "string" || node.src.trim().length === 0) fail(label + ".images[" + index + "].src must be a non-empty string");
      if (typeof node.alt !== "string" || node.alt.trim().length === 0) fail(label + ".images[" + index + "].alt must describe the image");
    });
  }
}

function validateSection(section, index) {
  const label = "sections[" + index + "]";
  if (!section || typeof section !== "object" || Array.isArray(section)) fail(label + " must be an object");
  onlyKeys(section, SECTION_FIELDS, label);
  nonEmptyText(section.heading, label + ".heading");
  validateContainer(section, label, SECTION_FIELDS);
  if (section.subsections !== undefined) {
    if (!Array.isArray(section.subsections) || section.subsections.length === 0) fail(label + ".subsections must be a non-empty array");
    section.subsections.forEach((subsection, subIndex) => {
      const at = label + ".subsections[" + subIndex + "]";
      if (!subsection || typeof subsection !== "object" || Array.isArray(subsection)) fail(at + " must be an object");
      onlyKeys(subsection, SUBSECTION_FIELDS, at);
      nonEmptyText(subsection.heading, at + ".heading");
      validateContainer(subsection, at, SUBSECTION_FIELDS);
    });
  }
}

export function validateDocument(document) {
  if (!document || typeof document !== "object" || Array.isArray(document)) fail("document must be a JSON object");
  if (!validateDocumentSchema(document)) fail("document does not satisfy document schema: " + ajv.errorsText(validateDocumentSchema.errors, { separator: "; " }));
  onlyKeys(document, DOC_FIELDS, "document");
  nonEmptyText(document.title, "title");
  nonEmptyText(document.language, "language");
  nonEmptyText(document.profile, "profile");
  if (!["rtl", "ltr"].includes(document.direction)) fail('direction must be "rtl" or "ltr"');
  if (document.description !== undefined && typeof document.description !== "string") fail("description must be a string");
  if (!Array.isArray(document.sections) || document.sections.length < 1) fail("sections must contain at least one section");
  document.sections.forEach(validateSection);
  return document;
}

function escapeHtml(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function escapeMarkdown(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\|/g, "\\|");
}
function markdownCodeFence(value) {
  const marker = String.fromCharCode(96);
  const matches = String(value).match(new RegExp(marker + "+", "g")) || [];
  let size = 3;
  for (const run of matches) size = Math.max(size, run.length + 1);
  return marker.repeat(size);
}

function inlineToMarkdown(nodes, direction) {
  return nodes
    .map((node) => {
      if (node.type === "link") return "[" + escapeMarkdown(node.text) + "](" + safeHref(node.href) + ")";
      // Markdown keeps logical order only: it has no isolation element, and invisible control
      // characters would break the surrounding tooling. HTML, DOCX and PPTX carry the isolation.
      if (node.type === "strong") return "**" + escapeMarkdown(node.value) + "**";
      if (node.type === "em") return "*" + escapeMarkdown(node.value) + "*";
      if (node.type === "code") return "`" + node.value.replace(/`/g, "\\`") + "`";
      return escapeMarkdown(node.value);
    })
    .join("");
}

function inlineToHtml(nodes, direction) {
  return nodes
    .map((node) => {
      if (node.type === "link") return '<a href="' + escapeHtml(safeHref(node.href)) + '" rel="noopener noreferrer">' + isolateHtml(node.text, direction) + "</a>";
      if (node.type === "strong") return "<strong>" + isolateHtml(node.value, direction) + "</strong>";
      if (node.type === "em") return "<em>" + isolateHtml(node.value, direction) + "</em>";
      if (node.type === "code") return "<code>" + escapeHtml(node.value) + "</code>";
      return isolateHtml(node.value, direction);
    })
    .join("");
}

export function renderMarkdown(document, options = {}) {
  validateDocument(document);
  const direction = document.direction;
  const blocks = toBlocks(document, { baseDir: options.baseDir ?? ROOT });
  const lines = ["# " + escapeMarkdown(document.title), ""];
  if (document.description) lines.push(escapeMarkdown(document.description), "");
  lines.push("> TKA Egypt · " + document.language + " · " + direction.toUpperCase(), "");
  for (const block of blocks) {
    if (block.kind === "heading") {
      lines.push((block.level === 3 ? "### " : "## ") + inlineToMarkdown(block.inline, direction), "");
    } else if (block.kind === "paragraph") {
      lines.push(inlineToMarkdown(block.inline, direction), "");
    } else if (block.kind === "bullets") {
      for (const item of block.items) lines.push("- " + inlineToMarkdown(item, direction));
      lines.push("");
    } else if (block.kind === "code") {
      const fence = markdownCodeFence(block.text);
      lines.push(fence, block.text, fence, "");
    } else if (block.kind === "table") {
      lines.push("| " + block.headers.map((cell) => inlineToMarkdown(cell, direction)).join(" | ") + " |");
      lines.push("| " + block.headers.map(() => "---").join(" | ") + " |");
      for (const row of block.rows) lines.push("| " + row.map((cell) => inlineToMarkdown(cell, direction)).join(" | ") + " |");
      lines.push("");
    } else if (block.kind === "images") {
      for (const image of block.items) {
        lines.push("![" + escapeMarkdown(image.alt) + "](" + image.src + ")");
        if (image.caption) lines.push("", "*" + escapeMarkdown(image.caption) + "*");
        lines.push("");
      }
    }
  }
  return lines.join("\n").trimEnd() + "\n";
}

export function renderHtml(document, tokens = extractDesignTokens(), options = {}) {
  validateDocument(document);
  const colors = tokens.colors;
  const direction = document.direction;
  const blocks = toBlocks(document, { baseDir: options.baseDir ?? ROOT });
  const body = [];
  let sectionCount = 0;
  for (const block of blocks) {
    if (block.kind === "heading") {
      if (block.level === 2) {
        sectionCount += 1;
        body.push('</section><section aria-labelledby="section-' + sectionCount + '"><h2 id="section-' + sectionCount + '">' + inlineToHtml(block.inline, direction) + "</h2>");
      } else {
        body.push("<h3>" + inlineToHtml(block.inline, direction) + "</h3>");
      }
    } else if (block.kind === "paragraph") {
      body.push("<p>" + inlineToHtml(block.inline, direction) + "</p>");
    } else if (block.kind === "bullets") {
      body.push("<ul>" + block.items.map((item) => "<li>" + inlineToHtml(item, direction) + "</li>").join("") + "</ul>");
    } else if (block.kind === "code") {
      body.push('<pre dir="ltr"><code>' + escapeHtml(block.text) + "</code></pre>");
    } else if (block.kind === "table") {
      const header = block.headers.map((cell) => '<th scope="col">' + inlineToHtml(cell, direction) + "</th>").join("");
      const rows = block.rows.map((row) => "<tr>" + row.map((cell) => "<td>" + inlineToHtml(cell, direction) + "</td>").join("") + "</tr>").join("");
      body.push('<div class="table-wrap"><table><thead><tr>' + header + "</tr></thead><tbody>" + rows + "</tbody></table></div>");
    } else if (block.kind === "images") {
      for (const image of block.items) {
        const data = "data:" + image.mime + ";base64," + image.buffer.toString("base64");
        body.push(
          '<figure><img src="' + data + '" width="' + image.width + '" height="' + image.height + '" alt="' + escapeHtml(image.alt) + '" loading="lazy" decoding="async">' +
            (image.caption ? "<figcaption>" + isolateHtml(image.caption, direction) + "</figcaption>" : "") +
            "</figure>",
        );
      }
    }
  }
  const sections = body.join("\n").replace(/^<\/section>/, "");
  return "<!doctype html>\n<html lang=\"" + escapeHtml(document.language) + "\" dir=\"" + direction + "\">\n<head>\n" +
    "<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n" +
    "<meta name=\"generator\" content=\"TKA Document System\">\n<title>" + escapeHtml(document.title) + "</title>\n<style>\n" + embeddedFontCss() + "\n" +
    ":root{color-scheme:light;--tka-brand-blue:" + colors.brand500 + ";--tka-brand-yellow:" + colors.accent500 +
    ";--tka-ink:" + colors.neutral800 + ";--tka-paper:" + colors.neutral0 + ";--tka-muted:" + colors.neutral600 +
    ";--tka-border:" + colors.neutral200 + ";--tka-subtle:" + colors.neutral50 + "}\n" +
    "*{box-sizing:border-box}html{background:var(--tka-paper);color:var(--tka-ink);font-family:\"" + escapeHtml(primaryFamily(tokens.fonts.body)) +
    "\",\"Segoe UI\",sans-serif;line-height:1.8}body{margin:0 auto;max-width:54rem;padding:2.5rem clamp(1rem,4vw,3rem)}" +
    "header{border-block-end:4px solid var(--tka-brand-blue);padding-block-end:1rem;margin-block-end:2rem}.wordmark{font-weight:700;color:var(--tka-brand-blue);font-size:.875rem;margin:0 0 .5rem}" +
    "h1,h2{font-family:\"" + escapeHtml(primaryFamily(tokens.fonts.display)) + "\",serif;line-height:1.35}h1{font-size:2rem;margin:.2rem 0;color:var(--tka-brand-blue)}" +
    "h2{font-size:1.35rem;margin-block:2rem .75rem;padding-block-end:.4rem;border-block-end:2px solid var(--tka-brand-yellow);color:var(--tka-brand-blue)}" +
    "h3{font-size:1.05rem;margin-block:1.5rem .5rem;color:var(--tka-ink)}" +
    "p,li{overflow-wrap:anywhere}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:var(--tka-subtle);border:1px solid var(--tka-border);border-radius:4px;padding:1rem;direction:ltr;text-align:left;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:.9rem}" +
    "table{border-collapse:collapse;width:100%;margin-block:1rem}th,td{border:1px solid var(--tka-border);padding:.6rem .75rem;text-align:start;vertical-align:top}th{background:var(--tka-subtle);font-weight:700}" +
    "figure{margin:1.25rem 0}img{max-width:100%;height:auto;border:1px solid var(--tka-border);border-radius:4px}figcaption{color:var(--tka-muted);font-size:.85rem;margin-block-start:.4rem}" +
    "a{color:var(--tka-brand-blue)}code{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:.9em}.description{color:var(--tka-muted);font-size:1.05rem}.meta{border-block-start:1px solid var(--tka-border);margin-block-start:3rem;padding-block-start:.75rem;color:var(--tka-muted);font-size:.8rem}" +
    "@media(max-width:36rem){body{padding:1.25rem}h1{font-size:1.6rem}.table-wrap{overflow-x:auto}}" +
    "@media print{body{max-width:none;padding:0}section{break-inside:avoid}h2{break-after:avoid}pre,table,tr,td,th,figure{break-inside:avoid}tr{break-after:auto}a{color:inherit;text-decoration:none}}" +
    "@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important;transition:none!important}}\n</style>\n</head>\n<body>\n" +
    "<header><p class=\"wordmark\">TKA EGYPT</p><h1>" + escapeHtml(document.title) + "</h1>" +
    (document.description ? "<p class=\"description\">" + isolateHtml(document.description, direction) + "</p>" : "") + "</header>\n" +
    "<main>" + sections + "</main>\n<footer class=\"meta\">TKA Egypt · " + escapeHtml(document.language) + " · " + direction.toUpperCase() + "</footer>\n</body>\n</html>\n";
}

const OFFICE_ENTRY = "documents/office/src/exporters.mjs";
async function loadOffice() {
  const path = resolve(ROOT, OFFICE_ENTRY);
  if (!existsSync(path)) {
    fail("the " + "Office exporter is not installed: install @tka-egypt/design-system-office to export DOCX, PDF or PPTX");
  }
  return import(path);
}

export async function inspectOfficePackage(buffer, format) {
  const office = await loadOffice();
  return office.inspectOfficePackage(buffer, format);
}

export async function renderDocument(document, format, options = {}) {
  validateDocument(document);
  const profile = loadProfile(options.profileId || document.profile || "tka-default");
  if (document.profile !== profile.id) fail("document profile " + document.profile + " does not match selected profile " + profile.id);
  if (!FORMATS.includes(format)) fail("unsupported format " + format + "; choose " + FORMATS.join(", "));
  if (!profile.documentDefaults.formats.includes(format)) fail("profile " + profile.id + " does not allow " + format);
  const tokens = extractDesignTokens();
  const baseDir = options.baseDir ?? ROOT;
  if (format === "markdown") return renderMarkdown(document, { baseDir });
  if (format === "html") return renderHtml(document, tokens, { baseDir });
  const office = await loadOffice();
  if (format === "docx") return office.renderDocx(document, tokens, { baseDir });
  if (format === "pdf") return office.renderPdf(document, tokens, { baseDir });
  if (format === "pptx") return office.renderPptx(document, tokens, { baseDir });
  fail("unsupported format " + format);
}
