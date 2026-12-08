// Renders every fixture in documents/examples to every format its profile allows.
//
// Two fixtures, on purpose: `acceptance-sample` is the short Arabic RTL acceptance document, and
// `long-report` is multi-page with a 48-row table, sub-headings, inline links and emphasis, an
// image, and mixed-direction strings. Pagination, table splitting and repeated headers are only
// exercised by the second one.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { FORMATS, ROOT, loadProfile, renderDocument } from "../documents/src/renderers.mjs";

const EXAMPLES = resolve(ROOT, "documents/examples");
const FIXTURES = ["acceptance-sample", "long-report"];
function arg(name, fallback) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : fallback;
}
const outputDir = resolve(arg("--out", ".test-artifacts/documents"));
mkdirSync(outputDir, { recursive: true });
const report = [];
for (const fixture of FIXTURES) {
  const document = JSON.parse(readFileSync(resolve(EXAMPLES, fixture + ".json"), "utf8"));
  const profile = loadProfile(document.profile);
  for (const format of FORMATS) {
    if (!profile.documentDefaults.formats.includes(format)) {
      report.push({ fixture, format, skipped: "not allowed by profile " + profile.id });
      continue;
    }
    const output = await renderDocument(document, format, { baseDir: EXAMPLES, fontPath: process.env.TKA_DOCUMENT_FONT });
    const extension = format === "markdown" ? "md" : format;
    const file = resolve(outputDir, fixture + "." + extension);
    writeFileSync(file, output);
    report.push({ fixture, format, file, bytes: Buffer.byteLength(output) });
  }
}
console.log(JSON.stringify({ status: "GENERATED", outputDir, artifacts: report }, null, 2));
