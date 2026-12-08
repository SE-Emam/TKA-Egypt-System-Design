// DOCX, PDF and PPTX exporters for the TKA Egypt document contract.
//
// These three formats need `docx`, `pptxgenjs` and `jszip`, so they live outside the core
// package. They share the core's validation, block normalisation and token artifact: nothing here
// owns a palette, and nothing here decides what a document contains.
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableRow, TableCell,
  WidthType, ShadingType, ImageRun, ExternalHyperlink,
} from "docx";
import PptxGenJS from "pptxgenjs";
import JSZip from "jszip";
import { validateDocument, extractDesignTokens, ROOT } from "@tka-egypt/design-system/documents";
import { toBlocks } from "@tka-egypt/design-system/documents/blocks";
import { splitDirectionalRuns } from "@tka-egypt/design-system/documents/inline";
import { fitImage } from "@tka-egypt/design-system/documents/images";
import { measureText, chunkToBox, measuredHeight, DEFAULT_FAMILY } from "@tka-egypt/design-system/documents/metrics";

function fail(message) {
  throw new Error("TKA Document System: " + message);
}

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------
function directionAlignment(rtl) { return rtl ? AlignmentType.RIGHT : AlignmentType.LEFT; }

function docxRuns(nodes, { rtl, font, size, color, bold = false }) {
  const runs = [];
  for (const node of nodes) {
    const value = node.type === "link" ? node.text : node.value;
    for (const part of splitDirectionalRuns(value, rtl ? "rtl" : "ltr")) {
      const options = {
        text: part.text,
        font,
        size,
        color,
        bold: bold || node.type === "strong",
        italics: node.type === "em",
        rightToLeft: rtl ? !part.ltr : false,
        ...(node.type === "code" ? { font: "Consolas", size: Math.max(16, (size ?? 22) - 2) } : {}),
      };
      runs.push(node.type === "link"
        ? new ExternalHyperlink({ children: [new TextRun({ ...options, style: "Hyperlink" })], link: node.href })
        : new TextRun(options));
    }
  }
  return runs;
}

function docxParagraph(nodes, { rtl, font, color, size, bold, heading, bullet, spacing }) {
  return new Paragraph({
    heading,
    bidirectional: rtl,
    alignment: directionAlignment(rtl),
    spacing: spacing ?? (heading ? { before: 180, after: 100 } : { after: 140 }),
    ...(bullet ? { bullet: { level: 0 } } : {}),
    children: docxRuns(nodes, { rtl, font, size, color, bold }),
  });
}

// ---------------------------------------------------------------------------
// DOCX
// ---------------------------------------------------------------------------
export async function renderDocx(document, tokens = extractDesignTokens(), options = {}) {
  validateDocument(document);
  const rtl = document.direction === "rtl";
  const c = tokens.colors;
  const blocks = toBlocks(document, { baseDir: options.baseDir ?? ROOT });
  const body = [];
  const children = [
    docxParagraph([{ type: "text", value: document.title }], { rtl, font: tokens.fontName, size: 34, color: c.brand500.slice(1), bold: true, heading: HeadingLevel.TITLE }),
  ];
  if (document.description) {
    children.push(docxParagraph([{ type: "text", value: document.description }], { rtl, font: tokens.fontName, size: 23, color: c.neutral800.slice(1) }));
  }
  children.push(docxParagraph([{ type: "text", value: "TKA Egypt · " + document.language + " · " + document.direction.toUpperCase() }], { rtl, font: tokens.fontName, size: 17, color: c.neutral800.slice(1) }));

  for (const block of blocks) {
    if (block.kind === "heading") {
      children.push(docxParagraph(block.inline, {
        rtl, font: tokens.fontName, size: block.level === 3 ? 24 : 28, color: c.brand500.slice(1), bold: true,
        heading: block.level === 3 ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_1,
      }));
      continue;
    }
    if (block.kind === "paragraph") {
      children.push(docxParagraph(block.inline, { rtl, font: tokens.fontName, color: c.neutral800.slice(1) }));
      continue;
    }
    if (block.kind === "bullets") {
      for (const item of block.items) children.push(docxParagraph(item, { rtl, font: tokens.fontName, color: c.neutral800.slice(1), bullet: true }));
      continue;
    }
    if (block.kind === "code") {
      for (const line of block.text.split("\n")) {
        children.push(new Paragraph({
          bidirectional: false,
          alignment: AlignmentType.LEFT,
          spacing: { before: 0, after: 0 },
          shading: { type: ShadingType.CLEAR, fill: c.neutral50.slice(1) },
          indent: { left: 180, right: 180 },
          children: [new TextRun({ text: line, font: "Consolas", size: 18, color: c.neutral800.slice(1), rightToLeft: false })],
        }));
      }
      children.push(new Paragraph({ text: "", spacing: { after: 120 } }));
      continue;
    }
    if (block.kind === "table") {
      const header = new TableRow({
        tableHeader: true,
        // A row that breaks across a page boundary leaves a fragment of one cell at the top of the
        // next page with its other cells empty. Rows are atomic in print: whole or moved whole.
        cantSplit: true,
        children: block.headers.map((cell) => new TableCell({
          shading: { type: ShadingType.CLEAR, fill: c.brand500.slice(1) },
          margins: { top: 90, bottom: 90, left: 110, right: 110 },
          children: [new Paragraph({
            bidirectional: rtl,
            alignment: directionAlignment(rtl),
            children: docxRuns(cell, { rtl, font: tokens.fontName, size: 18, color: "FFFFFF", bold: true }),
          })],
        })),
      });
      const rows = block.rows.map((row) => new TableRow({
        cantSplit: true,
        children: row.map((cell) => new TableCell({
          shading: { type: ShadingType.CLEAR, fill: c.neutral50.slice(1) },
          margins: { top: 90, bottom: 90, left: 110, right: 110 },
          children: [new Paragraph({
            bidirectional: rtl,
            alignment: directionAlignment(rtl),
            children: docxRuns(cell, { rtl, font: tokens.fontName, size: 18, color: c.neutral800.slice(1) }),
          })],
        })),
      }));
      children.push(new Table({
        rows: [header, ...rows],
        width: { size: 100, type: WidthType.PERCENTAGE },
        columnWidths: block.headers.map(() => Math.floor(9360 / block.headers.length)),
        // Column order is the table's own property, not something the cells fake. With
        // visuallyRightToLeft (w:bidiVisual) the renderer puts the first column on the right for an
        // RTL table, so the cells stay in logical order. Reversing them as well reverses twice in
        // any renderer that honours bidiVisual, and the item column jumps sides between renderers.
        visuallyRightToLeft: rtl,
      }));
      children.push(new Paragraph({ text: "", spacing: { after: 120 } }));
      continue;
    }
    if (block.kind === "images") {
      for (const image of block.items) {
        const size = fitImage({ width: image.width, height: image.height }, 600);
        children.push(new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 120, after: image.caption ? 40 : 160 },
          children: [new ImageRun({ data: image.buffer, type: image.mime === "image/png" ? "png" : "jpg", transformation: size, altText: { name: image.alt, description: image.alt, title: image.alt } })],
        }));
        if (image.caption) {
          children.push(new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 160 },
            children: docxRuns([{ type: "em", value: image.caption }], { rtl, font: tokens.fontName, size: 18, color: c.neutral600.slice(1) }),
          }));
        }
      }
    }
  }
  body.push(...children);

  const doc = new Document({
    creator: "TKA Egypt",
    title: document.title,
    subject: document.description || "TKA Egypt governed document",
    description: "Profile: " + document.profile + "; direction: " + document.direction + "; canonical tokens: panda.config.ts",
    styles: { default: { document: { run: { font: tokens.fontName, size: 22, color: c.neutral800.slice(1) } } } },
    sections: [{ properties: { page: { margin: { top: 1134, right: 1134, bottom: 1134, left: 1134 } } }, children: body }],
  });
  return Packer.toBuffer(doc);
}

// ---------------------------------------------------------------------------
// PDF (LibreOffice over the same governed DOCX)
// ---------------------------------------------------------------------------
export async function renderPdf(document, tokens = extractDesignTokens(), options = {}) {
  validateDocument(document);
  // LibreOffice applies a mature Arabic shaping and Unicode BiDi pipeline when rendering the same
  // governed DOCX representation. This avoids emitting a technically valid PDF whose mixed
  // RTL/LTR glyph order is visually wrong.
  const workDir = mkdtempSync(join(tmpdir(), "tka-document-pdf-"));
  const docxPath = join(workDir, "document.docx");
  const pdfPath = join(workDir, "document.pdf");
  try {
    const docx = await renderDocx(document, tokens, options);
    writeFileSync(docxPath, docx);
    const result = spawnSync("soffice", ["--headless", "--convert-to", "pdf", "--outdir", workDir, docxPath], { encoding: "utf8", timeout: 120000 });
    if (result.error?.code === "ENOENT") fail("PDF export requires LibreOffice (soffice) to be installed and available on PATH.");
    if (result.error) fail("LibreOffice PDF export failed to start: " + result.error.message);
    if (result.status !== 0) fail("LibreOffice PDF export exited " + result.status + ": " + (result.stderr || result.stdout || "").slice(-1600));
    if (!existsSync(pdfPath)) fail("LibreOffice completed without producing the expected PDF artifact.");
    const output = readFileSync(pdfPath);
    if (output.subarray(0, 5).toString("ascii") !== "%PDF-") fail("LibreOffice produced an invalid PDF header.");
    return output;
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
// PPTX
// ---------------------------------------------------------------------------
// 13.333in x 7.5in wide layout. The body box and the type sizes are the ones the fitting math
// below uses; change them together.
const SLIDE = { width: 13.333, height: 7.5 };
const BODY = { x: 0.75, y: 2.25, w: 11.85, h: 4.45 };
const POINTS_PER_INCH = 72;
const TEXT_SIZE = 18;
const TEXT_LINE_HEIGHT = 1.35;
const BODY_MAX_WIDTH = BODY.w * POINTS_PER_INCH - 14; // frame margin, in points
const BODY_MAX_HEIGHT = BODY.h * POINTS_PER_INCH - 14;
const CODE_SIZE = 15;
const CODE_MAX_WIDTH = (BODY.w - 0.4) * POINTS_PER_INCH - 14;

/** Segments of flowing text (paragraphs, bullets, sub-headings) packed into slides by measurement. */
function packSegments(segments, { maxWidth = BODY_MAX_WIDTH, maxHeight = BODY_MAX_HEIGHT, lineHeight = TEXT_LINE_HEIGHT } = {}) {
  const slides = [];
  let current = [];
  let used = 0;
  for (const segment of segments) {
    const size = segment.size ?? TEXT_SIZE;
    const height = measuredHeight(segment.text, { maxWidth, fontSize: size, lineHeight, weight: segment.bold ? 700 : 400 }) + (segment.spaceAfter ?? 8);
    if (current.length && used + height > maxHeight) {
      slides.push(current);
      current = [];
      used = 0;
    }
    if (height > maxHeight) {
      // A single segment taller than the box: split it by measured chunks.
      for (const chunk of chunkToBox(segment.text, { maxWidth, maxHeight, fontSize: size, lineHeight, weight: segment.bold ? 700 : 400 })) {
        slides.push([{ ...segment, text: chunk }]);
      }
      continue;
    }
    current.push(segment);
    used += height;
  }
  if (current.length) slides.push(current);
  return slides.length ? slides : [[]];
}

function pptxTextRuns(nodes, { rtl, fontSize, color, bold = false, lang }) {
  const runs = [];
  for (const node of nodes) {
    for (const part of splitDirectionalRuns(node.type === "link" ? node.text : node.value, rtl ? "rtl" : "ltr")) {
      runs.push({
        text: part.text,
        options: {
          fontFace: DEFAULT_FAMILY,
          fontSize,
          color,
          bold: bold || node.type === "strong",
          italic: node.type === "em",
          underline: node.type === "link" ? { color } : undefined,
          hyperlink: node.type === "link" ? { url: node.href } : undefined,
          rtlMode: rtl ? !part.ltr : false,
          lang,
        },
      });
    }
  }
  return runs;
}

export async function renderPptx(document, tokens = extractDesignTokens(), options = {}) {
  validateDocument(document);
  const rtl = document.direction === "rtl";
  const c = tokens.colors;
  const font = tokens.fontName;
  const blocks = toBlocks(document, { baseDir: options.baseDir ?? ROOT });
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  pptx.author = "TKA Egypt";
  pptx.company = "TKA Egypt";
  pptx.title = document.title;
  pptx.subject = document.description || "TKA Egypt governed document";
  pptx.lang = document.language;
  pptx.rtlMode = rtl;
  pptx.theme = { headFontFace: font, bodyFontFace: font, lang: document.language };
  const blue = c.brand500.slice(1);
  const yellow = c.accent500.slice(1);
  const ink = c.neutral800.slice(1);
  const white = c.neutral0.slice(1);
  const align = rtl ? "right" : "left";

  function contentSlide(title, subtitle = "") {
    const slide = pptx.addSlide();
    slide.background = { color: white };
    slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: SLIDE.width, h: 0.06, line: { color: blue, transparency: 100 }, fill: { color: blue } });
    slide.addText("TKA EGYPT", { x: rtl ? SLIDE.width - 3.55 : 0.55, y: 0.25, w: 3, h: 0.22, fontFace: font, fontSize: 8, bold: true, color: blue, margin: 0, align });
    slide.addShape(pptx.ShapeType.line, { x: 0.55, y: 0.57, w: SLIDE.width - 1.1, h: 0, line: { color: blue, width: 1.5 } });
    if (title) {
      slide.addText(title, { x: 0.65, y: 0.9, w: 12, h: 0.7, fontFace: font, fontSize: 26, bold: true, color: blue, align, valign: "mid", margin: 0.04, rtlMode: rtl, lang: document.language, fit: "shrink" });
    }
    if (subtitle) {
      slide.addText(subtitle, { x: 0.65, y: 1.62, w: 12, h: 0.5, fontFace: font, fontSize: 13, color: ink, align, valign: "top", margin: 0.05, rtlMode: rtl, lang: document.language, fit: "shrink" });
    }
    slide.addText(document.title, { x: 0.65, y: 7.05, w: 11.7, h: 0.2, fontFace: font, fontSize: 7, color: ink, align, margin: 0, rtlMode: rtl });
    return slide;
  }

  // Cover: a top brand band, the title, the description. No side stripe.
  const cover = pptx.addSlide();
  cover.background = { color: white };
  cover.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: SLIDE.width, h: 0.22, line: { color: blue, transparency: 100 }, fill: { color: blue } });
  cover.addShape(pptx.ShapeType.rect, { x: 0, y: 0.22, w: 2.4, h: 0.06, line: { color: yellow, transparency: 100 }, fill: { color: yellow } });
  cover.addText("TKA EGYPT", { x: 0.85, y: 1.05, w: 5.5, h: 0.35, fontFace: font, fontSize: 13, bold: true, color: blue, margin: 0, align });
  cover.addText(document.title, { x: 0.85, y: 2, w: 11.63, h: 1.6, fontFace: font, fontSize: 34, bold: true, color: blue, align, valign: "mid", margin: 0.04, rtlMode: rtl, lang: document.language, fit: "shrink" });
  if (document.description) {
    cover.addText(document.description, { x: 0.85, y: 3.7, w: 11.63, h: 1.1, fontFace: font, fontSize: 17, color: ink, align, valign: "top", margin: 0.05, rtlMode: rtl, lang: document.language, fit: "shrink" });
  }
  cover.addText(document.language + " · " + document.direction.toUpperCase() + " · " + document.profile, { x: 0.85, y: 6.55, w: 11.63, h: 0.28, fontFace: font, fontSize: 9, color: ink, align, margin: 0, rtlMode: rtl });

  // Group blocks under their section heading, then flow each group by measurement.
  let group = null;
  const groups = [];
  for (const block of blocks) {
    if (block.kind === "heading" && block.level === 2) {
      group = { title: block.inline, blocks: [] };
      groups.push(group);
      continue;
    }
    if (!group) { group = { title: null, blocks: [] }; groups.push(group); }
    group.blocks.push(block);
  }

  for (const section of groups) {
    const titleText = section.title ? section.title.map((node) => (node.type === "link" ? node.text : node.value)).join("") : "";
    const segments = [];
    const specials = [];
    for (const block of section.blocks) {
      if (block.kind === "heading" && block.level === 3) {
        const text = block.inline.map((node) => (node.type === "link" ? node.text : node.value)).join("");
        segments.push({ text, bold: true, size: 20, spaceAfter: 10 });
      } else if (block.kind === "paragraph") {
        const text = block.inline.map((node) => (node.type === "link" ? node.text : node.value)).join("");
        segments.push({ text, size: TEXT_SIZE, spaceAfter: 10 });
      } else if (block.kind === "bullets") {
        for (const item of block.items) {
          const text = item.map((node) => (node.type === "link" ? node.text : node.value)).join("");
          segments.push({ text: "• " + text, size: TEXT_SIZE, spaceAfter: 6, bullet: true });
        }
      } else {
        specials.push(block);
      }
    }
    if (segments.length) {
      const pages = packSegments(segments);
      pages.forEach((page, index) => {
        const slide = contentSlide(titleText, pages.length > 1 ? "Part " + (index + 1) + " of " + pages.length : "");
        slide.addText(
          page.map((segment) => ({
            text: segment.text,
            options: {
              fontFace: font,
              fontSize: segment.size ?? TEXT_SIZE,
              color: ink,
              bold: Boolean(segment.bold),
              align,
              rtlMode: rtl,
              lang: document.language,
              breakLine: true,
              paraSpaceAfterPt: segment.spaceAfter ?? 8,
              ...(segment.bullet ? { indentLevel: 0 } : {}),
            },
          })),
          { x: BODY.x, y: BODY.y, w: BODY.w, h: BODY.h, valign: "top", margin: 0.1, fit: "shrink" },
        );
      });
    }
    for (const block of specials) {
      if (block.kind === "code") {
        const chunks = chunkToBox(block.text, { maxWidth: CODE_MAX_WIDTH, maxHeight: BODY_MAX_HEIGHT - 20, fontSize: CODE_SIZE, lineHeight: 1.25 });
        chunks.forEach((chunk, index) => {
          const slide = contentSlide(titleText, chunks.length > 1 ? "Code · Part " + (index + 1) + " of " + chunks.length : "Code");
          slide.addShape(pptx.ShapeType.rect, { x: BODY.x, y: BODY.y, w: BODY.w, h: BODY.h, line: { color: c.neutral200.slice(1), width: 0.6 }, fill: { color: c.neutral50.slice(1) } });
          slide.addText(chunk, { x: BODY.x + 0.2, y: BODY.y + 0.2, w: BODY.w - 0.4, h: BODY.h - 0.4, fontFace: "Consolas", fontSize: CODE_SIZE, color: ink, valign: "top", align: "left", margin: 0.08, rtlMode: false, lang: "en", fit: "shrink" });
        });
      } else if (block.kind === "table") {
        // Split the table into slide-sized chunks ourselves, with the header repeated on each
        // slide. PptxGenJS autoPage can drop rows that do not fit the frame, and a dropped row in
        // a report is a wrong report.
        const rowHeight = 0.52;
        const rowsPerSlide = Math.max(3, Math.floor((BODY.h - rowHeight * 2) / rowHeight));
        const chunks = [];
        for (let index = 0; index < block.rows.length; index += rowsPerSlide) {
          chunks.push(block.rows.slice(index, index + rowsPerSlide));
        }
        chunks.forEach((chunk, index) => {
          const first = index * rowsPerSlide + 1;
          const last = first + chunk.length - 1;
          const subtitle = chunks.length > 1 ? "Data table · rows " + first + "–" + last + " of " + block.rows.length : "Data table";
          const slide = contentSlide(titleText, subtitle);
          // PptxGenJS rtlMode only sets the paragraph direction inside a cell; it does not order
          // columns. PowerPoint and LibreOffice both keep the authored order, so an RTL deck has to
          // author the columns right-to-left, the way the HTML table gets it from dir="rtl".
          const tableRows = [block.headers, ...chunk].map((row, rowIndex) => (rtl ? row.slice().reverse() : row).map((cell) => ({
            text: cell.map((node) => (node.type === "link" ? node.text : node.value)).join(""),
            options: rowIndex === 0
              ? { bold: true, color: white, fill: { color: blue }, align }
              : { color: ink, fill: { color: white }, align },
          })));
          const columnWidth = BODY.w / block.headers.length;
          slide.addTable(tableRows, {
            x: BODY.x, y: BODY.y, w: BODY.w, colW: block.headers.map(() => columnWidth),
            rowH: rowHeight, fontFace: font, fontSize: 13, color: ink,
            border: { type: "solid", pt: 0.6, color: c.neutral200.slice(1) },
            margin: 0.08, autoPage: false, rtlMode: rtl, valign: "mid",
          });
        });
      } else if (block.kind === "images") {
        for (const image of block.items) {
          const slide = contentSlide(titleText, image.caption ? "Figure" : "");
          slide.addImage({ path: image.path, ...sizingContain(image, { x: BODY.x, y: BODY.y, w: BODY.w, h: BODY.h - 0.4 }) });
          if (image.caption) {
            slide.addText(image.caption, { x: BODY.x, y: BODY.y + BODY.h - 0.35, w: BODY.w, h: 0.3, fontFace: font, fontSize: 11, italic: true, color: ink, align, rtlMode: rtl, margin: 0 });
          }
        }
      }
    }
    if (!segments.length && !specials.length) contentSlide(titleText);
  }
  return Buffer.from(await pptx.write({ outputType: "nodebuffer" }));
}

function sizingContain(image, box) {
  const boxWidth = box.w * POINTS_PER_INCH;
  const boxHeight = box.h * POINTS_PER_INCH;
  const scale = Math.min(boxWidth / image.width, boxHeight / image.height, 1);
  const width = image.width * scale / POINTS_PER_INCH;
  const height = image.height * scale / POINTS_PER_INCH;
  return {
    x: box.x + (box.w - width) / 2,
    y: box.y + (box.h - height) / 2,
    w: width,
    h: height,
  };
}

// ---------------------------------------------------------------------------
// Structure inspection
// ---------------------------------------------------------------------------
export async function inspectOfficePackage(buffer, format) {
  const zip = await JSZip.loadAsync(buffer, { checkCRC32: true });
  const needed = format === "docx"
    ? ["[Content_Types].xml", "_rels/.rels", "word/document.xml"]
    : format === "pptx"
      ? ["[Content_Types].xml", "_rels/.rels", "ppt/presentation.xml", "ppt/slides/slide1.xml"]
      : [];
  for (const part of needed) if (!zip.file(part)) fail(format.toUpperCase() + " missing OOXML part " + part);
  if (format === "docx") {
    const xml = await zip.file("word/document.xml").async("string");
    if (!xml.includes("w:document") || !xml.includes("w:body")) fail("DOCX document.xml is invalid");
    return { entries: Object.keys(zip.files).length, documentXml: xml, media: Object.keys(zip.files).filter((name) => name.startsWith("word/media/")) };
  }
  if (format === "pptx") {
    const xml = await zip.file("ppt/presentation.xml").async("string");
    if (!xml.includes("p:presentation")) fail("PPTX presentation.xml is invalid");
    const slidePaths = Object.keys(zip.files)
      .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
      .sort((a, b) => Number(a.match(/slide(\d+)/)[1]) - Number(b.match(/slide(\d+)/)[1]));
    const slideXmls = await Promise.all(slidePaths.map((name) => zip.file(name).async("string")));
    return {
      entries: Object.keys(zip.files).length,
      slides: slidePaths.length,
      presentationXml: xml,
      slideXmls,
      media: Object.keys(zip.files).filter((name) => name.startsWith("ppt/media/")),
    };
  }
  return { entries: Object.keys(zip.files).length };
}

export { measureText, chunkToBox, measuredHeight, BODY, TEXT_SIZE, TEXT_LINE_HEIGHT, BODY_MAX_WIDTH, BODY_MAX_HEIGHT };
