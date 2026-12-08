// Turns a validated document into the block list every renderer walks (DS-9).
//
// One normalisation pass means Markdown, HTML, DOCX and PPTX cannot disagree about what a
// document contains, and adding a block type is one change here instead of four.
import { normalizeInline } from "./inline.mjs";
import { loadImage } from "./images.mjs";

export const SECTION_FIELDS = new Set(["heading", "paragraphs", "bullets", "code", "table", "images", "subsections"]);
export const SUBSECTION_FIELDS = new Set(["heading", "paragraphs", "bullets", "code", "table", "images"]);
export const CONTENT_KEYS = ["paragraphs", "bullets", "code", "table", "images"];

function fail(message) {
  throw new Error("TKA Document System: " + message);
}

export function normalizeTable(table, label) {
  if (!table || typeof table !== "object" || Array.isArray(table)) fail(label + ".table must be an object");
  for (const key of Object.keys(table)) if (!["headers", "rows"].includes(key)) fail(label + ".table has unsupported field " + key);
  if (!Array.isArray(table.headers) || table.headers.length < 1) fail(label + ".table.headers must contain one or more columns");
  const headers = table.headers.map((value, index) => normalizeInline(value, label + ".table.headers[" + index + "]"));
  if (!Array.isArray(table.rows)) fail(label + ".table.rows must be an array");
  const rows = table.rows.map((row, rowIndex) => {
    if (!Array.isArray(row) || row.length !== headers.length) fail(label + ".table.rows[" + rowIndex + "] must be string arrays matching the header width");
    return row.map((cell, cellIndex) => normalizeInline(cell, label + ".table.rows[" + rowIndex + "][" + cellIndex + "]"));
  });
  return { headers, rows };
}

function contentBlocks(container, label, baseDir, level) {
  const blocks = [];
  for (const [index, paragraph] of (container.paragraphs ?? []).entries()) {
    blocks.push({ kind: "paragraph", inline: normalizeInline(paragraph, label + ".paragraphs[" + index + "]") });
  }
  if (container.bullets !== undefined) {
    if (!Array.isArray(container.bullets) || container.bullets.length === 0) fail(label + ".bullets must be a non-empty array");
    blocks.push({ kind: "bullets", items: container.bullets.map((item, index) => normalizeInline(item, label + ".bullets[" + index + "]")) });
  }
  if (container.code !== undefined) {
    if (typeof container.code !== "string" || container.code.trim().length === 0) fail(label + ".code must be a non-empty string");
    blocks.push({ kind: "code", text: container.code });
  }
  if (container.table !== undefined) blocks.push({ kind: "table", ...normalizeTable(container.table, label) });
  if (container.images !== undefined) {
    if (!Array.isArray(container.images) || container.images.length === 0) fail(label + ".images must be a non-empty array");
    blocks.push({ kind: "images", items: container.images.map((node, index) => loadImage(node, label + ".images[" + index + "]", baseDir)) });
  }
  if (level === 2 && container.subsections !== undefined) {
    if (!Array.isArray(container.subsections) || container.subsections.length === 0) fail(label + ".subsections must be a non-empty array");
    for (const [index, subsection] of container.subsections.entries()) {
      const at = label + ".subsections[" + index + "]";
      if (!subsection || typeof subsection !== "object" || Array.isArray(subsection)) fail(at + " must be an object");
      for (const key of Object.keys(subsection)) if (!SUBSECTION_FIELDS.has(key)) fail(at + " has unsupported field " + key);
      if (typeof subsection.heading !== "string" || subsection.heading.trim().length === 0) fail(at + ".heading must be a non-empty string");
      if (!CONTENT_KEYS.some((key) => subsection[key] !== undefined)) fail(at + " must contain paragraphs, bullets, code, a table, or images");
      blocks.push({ kind: "heading", level: 3, inline: normalizeInline(subsection.heading, at + ".heading") });
      blocks.push(...contentBlocks(subsection, at, baseDir, 3));
    }
  } else if (container.subsections !== undefined) {
    fail(label + ".subsections are allowed one level deep, on a section");
  }
  return blocks;
}

/** The ordered block list for a document. `baseDir` resolves relative image paths. */
export function toBlocks(document, { baseDir }) {
  const blocks = [];
  for (const [index, section] of document.sections.entries()) {
    const label = "sections[" + index + "]";
    blocks.push({ kind: "heading", level: 2, inline: normalizeInline(section.heading, label + ".heading") });
    blocks.push(...contentBlocks(section, label, baseDir, 2));
  }
  return blocks;
}
