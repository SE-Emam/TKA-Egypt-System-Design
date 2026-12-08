// Governance checks for the document system: files, schemas, profiles, package boundaries.
// Exporter behaviour is verified separately by the renderer tests and the acceptance fixtures.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const failures = [];
const requiredFiles = [
  "docs/document-system.md",
  "documents/schemas/document.schema.json",
  "documents/schemas/project-profile.schema.json",
  "documents/profiles/tka-default.json",
  "documents/examples/acceptance-sample.json",
  "documents/examples/long-report.json",
  "documents/examples/assets/content-flow.png",
  "documents/src/renderers.mjs",
  "documents/src/inline.mjs",
  "documents/src/blocks.mjs",
  "documents/src/images.mjs",
  "documents/src/metrics.mjs",
  "documents/src/text-metrics.json",
  "documents/office/package.json",
  "documents/office/src/exporters.mjs",
  "tests/document-system.test.mjs",
  "scripts/render-document.mjs",
  "scripts/generate-document-fixtures.mjs",
  "scripts/check-rendered-documents.mjs",
];
for (const path of requiredFiles) if (!existsSync(join(root, path))) failures.push("Missing required document-system file: " + path);

function parseJson(path) {
  try { return JSON.parse(readFileSync(join(root, path), "utf8")); }
  catch (error) { failures.push("Invalid or unreadable JSON " + path + ": " + error.message); return null; }
}
const config = readFileSync(join(root, "panda.config.ts"), "utf8");
for (const [label, value] of [["TKA royal blue", "#0846ED"], ["TKA yellow", "#FEB700"]]) {
  if (!config.includes(value)) failures.push("Canonical token source is missing " + label + " " + value);
}

const packageJson = parseJson("package.json");
const officePackage = parseJson("documents/office/package.json");
if (!packageJson?.dependencies?.ajv) failures.push("Missing runtime dependency for schema validation: ajv");
// The Office exporters are a separate package: the core must not depend on their libraries.
for (const dependency of ["docx", "pptxgenjs", "jszip"]) {
  if (packageJson?.dependencies?.[dependency]) failures.push("The core package must not depend on " + dependency + "; it belongs to @tka-egypt/design-system-office");
  if (!officePackage?.dependencies?.[dependency]) failures.push("The office package must declare " + dependency);
}
if (packageJson?.files?.some((entry) => entry.startsWith("documents/office"))) failures.push("The core package must not ship documents/office");
if (officePackage?.version !== packageJson?.version) failures.push("The office package version must match the core package version");
for (const script of ["check:documents", "docs:render", "docs:fixtures", "docs:visual-check", "metrics:build", "metrics:check", "example:build"]) {
  if (!packageJson?.scripts?.[script]) failures.push("Missing package script: " + script);
}

const profileSchema = parseJson("documents/schemas/project-profile.schema.json");
const documentSchema = parseJson("documents/schemas/document.schema.json");
if (profileSchema?.properties?.brand?.properties?.tokenSource?.const !== "panda.config.ts") failures.push("Profiles must point to panda.config.ts as the canonical token source.");
if (profileSchema?.properties?.brand?.properties?.allowAnchorOverrides?.const !== false) failures.push("Profiles must forbid protected brand-anchor overrides.");
const formatsSchema = profileSchema?.properties?.documentDefaults?.properties?.formats;
if (formatsSchema?.minItems !== 1) failures.push("A profile must be able to restrict its formats (formats.minItems must be 1)");
if (documentSchema?.additionalProperties !== false) failures.push("Document content contract must reject unknown top-level properties.");
for (const key of ["paragraphs", "bullets", "code", "table", "images"]) {
  if (!documentSchema?.$defs?.inlineText && key === "paragraphs") failures.push("Document schema must define inline rich text");
}
if (!documentSchema?.$defs?.image) failures.push("Document schema must support image blocks");

const example = parseJson("documents/examples/acceptance-sample.json");
if (example?.profile !== "tka-default" || example?.direction !== "rtl" || example?.language !== "ar") failures.push("Acceptance fixture must exercise the explicit default Arabic RTL profile.");
if (!Array.isArray(example?.sections) || !example.sections.some((section) => section.code !== undefined) || !example.sections.some((section) => section.table)) {
  failures.push("Acceptance fixture must include code and a table in real output checks.");
}
const longReport = parseJson("documents/examples/long-report.json");
const longTable = longReport?.sections?.find((section) => section.table)?.table;
if (!longTable || longTable.rows.length < 40) failures.push("The long-report fixture must carry a table long enough to paginate (40+ rows)");
if (!longReport?.sections?.some((section) => section.subsections)) failures.push("The long-report fixture must exercise sub-headings");
if (!longReport?.sections?.some((section) => section.images)) failures.push("The long-report fixture must exercise an image block");

const renderer = existsSync(join(root, "documents/src/renderers.mjs")) ? readFileSync(join(root, "documents/src/renderers.mjs"), "utf8") : "";
const office = existsSync(join(root, "documents/office/src/exporters.mjs")) ? readFileSync(join(root, "documents/office/src/exporters.mjs"), "utf8") : "";
for (const format of ["markdown", "html"]) {
  if (!renderer.includes('format === "' + format + '"')) failures.push("No core renderer dispatch found for format " + format);
}
for (const [format, fn] of [["docx", "renderDocx"], ["pdf", "renderPdf"], ["pptx", "renderPptx"]]) {
  if (!renderer.includes('format === "' + format + '"')) failures.push("No dispatch to the office package for format " + format);
  if (!office.includes("export async function " + fn)) failures.push("The office package does not export " + fn);
}
if (/panda\.config\.ts"\s*\)/.test(renderer) && /readFileSync\([^)]*panda\.config/.test(renderer)) failures.push("Renderers must not parse panda.config.ts; they read tokens.json");

const profilesDir = join(root, "documents/profiles");
if (existsSync(profilesDir)) for (const name of readdirSync(profilesDir).filter((file) => file.endsWith(".json"))) {
  const path = join("documents/profiles", name);
  const profile = parseJson(path);
  if (!profile) continue;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(profile.id ?? "")) failures.push("Invalid profile id in " + path);
  if (profile.brand?.tokenSource !== "panda.config.ts") failures.push("Non-canonical token source in " + path);
  if (profile.brand?.allowAnchorOverrides !== false) failures.push("Protected brand anchors can be overridden in " + path);
  for (const anchor of ["brand.500", "accent.500"]) if (!profile.brand?.protectedAnchors?.includes(anchor)) failures.push("Missing protected anchor " + anchor + " in " + path);
  const formats = profile.documentDefaults?.formats ?? [];
  if (formats.length < 1) failures.push("Profile " + path + " declares no output format");
  if (profile.id === "tka-default") {
    for (const format of ["docx", "pdf", "markdown", "html", "pptx"]) {
      if (!formats.includes(format)) failures.push("The default profile must declare format " + format);
    }
  }
  if (!["rtl", "ltr"].includes(profile.documentDefaults?.direction)) failures.push("Invalid direction in " + path);
}
if (!existsSync(join(root, "documents/profiles/html-only-example.json"))) failures.push("A restricted-format profile example is missing");
else if (JSON.parse(readFileSync(join(root, "documents/profiles/html-only-example.json"), "utf8")).documentDefaults.formats.includes("docx")) {
  failures.push("The restricted-format profile example must actually restrict formats");
}
if (failures.length) {
  console.error("TKA document-system checks FAILED:");
  for (const failure of failures) console.error("- " + failure);
  process.exitCode = 1;
} else {
  console.log("TKA document-system governance checks passed. Exporter behavior is verified separately by renderer/acceptance tests.");
}
