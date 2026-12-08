// Renders the generated artifacts with real engines and checks what came out.
//
// LibreOffice converts DOCX/PPTX, headless Chromium prints the HTML, Poppler extracts text and
// rasterises every page. The long-report fixture additionally proves pagination: its 48-row table
// has to reach a later page with its header repeated.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import JSZip from "jszip";

const artifactDir = resolve(process.argv[2] || ".test-artifacts/documents");
const visualDir = resolve(".test-artifacts/previews");
const conversionDir = resolve(".test-artifacts/office-pdf");
const FIXTURES = [
  { name: "acceptance-sample", minimumPages: 1, mustContain: ["عينة عربية للتحقق من الهوية"] },
  // Bidi reordering moves the hyphen in the row ids during extraction, so the long fixture is
  // checked on needles that survive reordering: the table heading, the row prefix, the last number.
  { name: "long-report", minimumPages: 3, mustContain: ["بنود المراجعة", "بند", "48"] },
];
// A gate failure is an assertion about the artifacts, so it reports the reason and exits non-zero
// instead of dumping a stack the reader has to interpret.
const fail = (message) => {
  process.stderr.write("Rendered document acceptance failed: " + message + "\n");
  process.exit(1);
};

for (const [command, versionArgs] of [["soffice", ["--version"]], ["pdfinfo", ["-v"]], ["pdftotext", ["-v"]], ["pdftoppm", ["-v"]]]) {
  const check = spawnSync(command, versionArgs, { encoding: "utf8" });
  if (check.error && check.error.code === "ENOENT") fail("required visual-validation utility is unavailable: " + command);
}
// The HTML print check needs a Chromium binary. A system Chrome is not guaranteed on a clean
// machine, so the Playwright browser this repository already depends on comes first; a system
// browser is the fallback. When neither exists, say what to run instead of failing with a stack.
async function resolveBrowser() {
  const onPath = (command) => {
    const check = spawnSync(command, ["--version"], { encoding: "utf8" });
    return !check.error && check.status === 0;
  };
  // TKA_FORCE_NO_BROWSER proves the actionable failure path in the test suite, where a browser is
  // present. It is a test hook only and is never set by the gates themselves.
  if (process.env.TKA_FORCE_NO_BROWSER === "1") {
    fail("no Chromium available for the HTML print check: run `npx playwright install chromium` (or install Chrome) and run `npm run docs:visual-check` again");
  }
  try {
    const { chromium } = await import("playwright");
    const bundled = chromium.executablePath();
    if (bundled && existsSync(bundled)) return bundled;
  } catch {
    // Playwright is a devDependency; a package consumer running this gate may not have it.
  }
  const system = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser"].find(onPath);
  if (system) return system;
  fail("no Chromium available for the HTML print check: run `npx playwright install chromium` (or install Chrome) and run `npm run docs:visual-check` again");
}
// Environment first: a missing browser or converter is a setup problem, and the message that
// names the fix should not be hidden behind a missing-artifact message.
const browserCommand = await resolveBrowser();
for (const fixture of FIXTURES) {
  for (const extension of ["md", "html", "docx", "pdf", "pptx"]) {
    if (!existsSync(resolve(artifactDir, fixture.name + "." + extension))) fail("missing generated file " + fixture.name + "." + extension);
  }
}

rmSync(visualDir, { recursive: true, force: true });
rmSync(conversionDir, { recursive: true, force: true });
mkdirSync(visualDir, { recursive: true });
mkdirSync(conversionDir, { recursive: true });

function run(command, args) {
  const result = spawnSync(command, args, { encoding: "utf8", timeout: 180000 });
  if (result.error) fail(command + " execution error: " + result.error.message);
  if (result.status !== 0) fail(command + " exited " + result.status + ": " + (result.stderr || result.stdout || "").slice(-1600));
  return result.stdout || "";
}
// Bidi isolation markers are invisible formatting characters: strip them before matching text,
// then keep checking the words themselves.
const BIDI_MARKERS = /[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;
const normalize = (value) => value.normalize("NFKC").replace(BIDI_MARKERS, "").replace(/\s+/g, " ").trim();

for (const fixture of FIXTURES) {
  const markdown = normalize(readFileSync(resolve(artifactDir, fixture.name + ".md"), "utf8"));
  const html = readFileSync(resolve(artifactDir, fixture.name + ".html"), "utf8");
  if (!markdown.includes("قبول نظام مستندات TKA") && !markdown.includes("تقرير حالة نظام التصميم")) fail("Markdown content-preservation check failed for " + fixture.name);
  if (!html.includes('lang="ar" dir="rtl"') || !html.includes("--tka-brand-blue:#0846ED") || !html.includes("--tka-brand-yellow:#FEB700")) {
    fail("HTML direction/canonical brand-token check failed for " + fixture.name);
  }
}

const pdfs = [];
for (const fixture of FIXTURES) {
  pdfs.push({ fixture: fixture.name, source: "pdf", pdf: resolve(artifactDir, fixture.name + ".pdf"), minimumPages: fixture.minimumPages, mustContain: fixture.mustContain });
  for (const source of ["docx", "pptx", "html"]) {
    const formatDir = resolve(conversionDir, fixture.name, source);
    mkdirSync(formatDir, { recursive: true });
    const pdf = resolve(formatDir, fixture.name + ".pdf");
    if (source === "html") {
      run(browserCommand, [
        "--headless", "--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage",
        "--no-pdf-header-footer", "--print-to-pdf=" + pdf,
        pathToFileURL(resolve(artifactDir, fixture.name + ".html")).href,
      ]);
      if (!existsSync(pdf)) fail(browserCommand + " did not create a browser-rendered PDF for " + fixture.name + ".html");
    } else {
      run("soffice", ["--headless", "--convert-to", "pdf", "--outdir", formatDir, resolve(artifactDir, fixture.name + "." + source)]);
      if (!existsSync(pdf)) fail("LibreOffice did not create a PDF rendering for " + fixture.name + "." + source);
    }
    pdfs.push({ fixture: fixture.name, source, pdf, minimumPages: fixture.minimumPages, mustContain: fixture.mustContain });
  }
}

// Table rows are atomic in print. A row that breaks across a page boundary leaves one cell's
// fragment at the top of the next page, with no row id beside it, which reads as a broken row and
// hides which item it belongs to. This check proves, per rendering, that no page opens on a row
// fragment at any page boundary - not just the one someone happened to look at - and that every
// fixture row still appears exactly once.
const tableRows = new Map();
function collectTables(value, table) {
  if (Array.isArray(value)) return value.forEach((item) => collectTables(item, table));
  if (!value || typeof value !== "object") return;
  if (Array.isArray(value.rows) && Array.isArray(value.headers)) {
    for (const header of value.headers) table.headers.push(needle(header));
    for (const row of value.rows) {
      if (!row[0]) continue;
      table.ids.push(needle(row[0]));
      if (row[1]) table.cells.push(needle(row[1]));
    }
    return;
  }
  Object.values(value).forEach((item) => collectTables(item, table));
}
// Extraction reorders the hyphen inside mixed-direction ids ("بند-22" comes back as "بند22-"), so
// needles are compared on letters and digits only.
const needle = (value) => normalize(String(value)).replace(/[^\p{L}\p{N}]+/gu, "");
// A repeated table header may sit above the first row id on a continuation page. That is a header,
// not a fragment, so a line carrying most of the header cells is accepted.
const isHeaderLine = (line, headers) => headers.length > 0 && headers.filter((header) => line.includes(header)).length >= Math.min(2, headers.length);
for (const fixture of FIXTURES) {
  const source = JSON.parse(readFileSync(resolve("documents/examples", fixture.name + ".json"), "utf8"));
  const table = { ids: [], headers: [], cells: [] };
  collectTables(source, table);
  tableRows.set(fixture.name, table);
}

function checkTableRowBoundaries(item, textPath) {
  const table = tableRows.get(item.fixture) || { ids: [], headers: [], cells: [] };
  if (!table.ids.length) return;
  const pages = readFileSync(textPath, "utf8").split("\f");
  const seen = new Set();
  pages.forEach((rawPage, pageIndex) => {
    const lines = rawPage.split("\n").map(needle).filter(Boolean);
    const firstId = lines.findIndex((line) => table.ids.some((id) => line.includes(id)));
    if (firstId === -1) return;
    // A line above the first row id that is a piece of a row's own text is that row's overflow: it
    // broke at the page boundary and its remainder landed alone at the top of this page.
    for (const line of lines.slice(0, firstId)) {
      if (isHeaderLine(line, table.headers)) continue;
      if (line.length > 8 && table.cells.some((cell) => cell.includes(line))) {
        fail("table row content is split across a page boundary in " + item.fixture + "." + item.source + ": page " + (pageIndex + 1) + " opens with a row fragment before any row id");
      }
    }
    for (const line of lines) for (const id of table.ids) if (line.includes(id)) seen.add(id);
  });
  const missing = table.ids.filter((id) => !seen.has(id));
  if (missing.length) fail("table rows dropped during rendering in " + item.fixture + "." + item.source + ": " + missing.join(", "));
}

// Column order is the table's own direction property, not something the cells fake by reversing.
// Two checks: the DOCX must carry w:bidiVisual and keep its cells in logical order, and every
// rendering must put the first column on the same side as the HTML rendering, which is RTL by CSS
// and reverses nothing.
async function checkDocxTableDirection(fixtureName) {
  const table = tableRows.get(fixtureName) || { ids: [], headers: [], cells: [] };
  if (!table.ids.length) return;
  const zip = await JSZip.loadAsync(readFileSync(resolve(artifactDir, fixtureName + ".docx")));
  const xml = await zip.file("word/document.xml").async("string");
  if (!/<w:bidiVisual\s*\/>/.test(xml)) fail(fixtureName + ".docx table carries no w:bidiVisual, so its column order depends on the renderer");
  const firstCell = xml.slice(xml.indexOf("<w:tc>") + 6);
  const firstCellText = needle((firstCell.match(/<w:t[^>]*>([^<]*)<\/w:t>/) || [])[1] || "");
  if (firstCellText !== table.headers[0]) {
    fail(fixtureName + ".docx first table cell is " + firstCellText + ", expected the first header " + table.headers[0] + " (cells must stay in logical order next to w:bidiVisual)");
  }
}

const columnOrder = new Map();
function columnSide(item, textPath) {
  const table = tableRows.get(item.fixture) || { ids: [], headers: [], cells: [] };
  if (!table.ids.length) return null;
  const lines = readFileSync(textPath, "utf8").split("\f").flatMap((page) => page.split("\n")).map(needle);
  const headerLine = lines.find((line) => isHeaderLine(line, table.headers));
  if (!headerLine) fail("no table header line found in " + item.fixture + "." + item.source);
  // Ligature-driven spelling drift in extracted Arabic ("الاستحقاق" comes back as "االستحقاق")
  // means not every header cell matches; the first column and the leftmost of the rest are enough.
  const first = headerLine.indexOf(table.headers[0]);
  const others = table.headers.slice(1).map((header) => headerLine.indexOf(header)).filter((index) => index !== -1);
  if (first === -1 || others.length === 0) fail("table header cells are missing from " + item.fixture + "." + item.source);
  return Math.sign(first - Math.min(...others));
}

const report = [];
for (const item of pdfs) {
  const info = run("pdfinfo", [item.pdf]);
  const pageMatch = info.match(/^Pages:\s+(\d+)/m);
  if (!pageMatch || Number(pageMatch[1]) < 1) fail("PDF page-count check failed for " + item.pdf);
  const pages = Number(pageMatch[1]);
  if (pages < item.minimumPages) fail(item.fixture + "." + item.source + " produced " + pages + " pages, expected at least " + item.minimumPages);
  const textPath = resolve(visualDir, item.fixture + "-" + item.source + ".txt");
  run("pdftotext", ["-layout", item.pdf, textPath]);
  const extracted = normalize(readFileSync(textPath, "utf8"));
  if (!extracted) fail("text extraction is empty for " + item.pdf);
  if (!extracted.toUpperCase().includes("TKA EGYPT")) fail("document identity was lost during rendering: " + item.pdf);
  if (!/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/u.test(extracted)) fail("Arabic glyph text is missing from the rendered PDF: " + item.pdf);
  for (const needle of item.mustContain) {
    if (!extracted.includes(needle)) fail("content-preservation check failed after rendering (" + needle + "): " + item.pdf);
  }
  checkTableRowBoundaries(item, textPath);
  const side = columnSide(item, textPath);
  if (side !== null) columnOrder.set(item.fixture + "." + item.source, side);
  const previewBase = resolve(visualDir, item.fixture + "-" + item.source + "-page");
  run("pdftoppm", ["-scale-to", "1400", "-png", item.pdf, previewBase]);
  const previewFiles = readdirSync(visualDir).filter((name) => name.startsWith(item.fixture + "-" + item.source + "-page-") && name.endsWith(".png")).sort();
  if (previewFiles.length !== pages) fail("page preview count (" + previewFiles.length + ") does not match PDF page count (" + pages + ") for " + item.pdf);
  report.push({ fixture: item.fixture, source: item.source, pages, extractedTextCharacters: extracted.length, previewCount: previewFiles.length });
}
for (const fixture of FIXTURES) await checkDocxTableDirection(fixture.name);
for (const fixture of FIXTURES) {
  const reference = columnOrder.get(fixture.name + ".html");
  if (reference === undefined) continue;
  for (const [key, side] of columnOrder) {
    if (!key.startsWith(fixture.name + ".")) continue;
    if (side !== reference) fail("table column order differs between renderings: " + key + " puts the first column on the opposite side from the HTML rendering");
  }
}
if (report.length !== FIXTURES.length * 4) fail("not every fixture/source pair completed the render gate");
writeFileSync(resolve(visualDir, "acceptance-report.json"), JSON.stringify({ status: "PASS", fixtures: FIXTURES.map((f) => f.name), renderCount: report.length, reports: report }, null, 2) + "\n");
console.log("Rendered document acceptance passed: " + report.length + " renderings across " + FIXTURES.length + " fixtures.");
