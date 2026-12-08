// Fails when documents/src/text-metrics.json no longer matches the shipped fonts.
//
// The renderers measure text with this artifact, so a replaced or re-instanced font would make
// every fit decision silently wrong. Regenerate with `npm run metrics:build`.
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ARTIFACT = resolve(ROOT, "documents/src/text-metrics.json");
const FONTS = {
  "Readex Pro": "fonts/readex-pro/ReadexPro.woff2",
  "El Messiri": "fonts/el-messiri/ElMessiri.woff2",
};
const failures = [];
if (!existsSync(ARTIFACT)) failures.push("documents/src/text-metrics.json is missing; run npm run metrics:build");
else {
  const artifact = JSON.parse(readFileSync(ARTIFACT, "utf8"));
  for (const [family, file] of Object.entries(FONTS)) {
    const path = resolve(ROOT, file);
    if (!existsSync(path)) { failures.push("missing font file " + file); continue; }
    const digest = createHash("sha256").update(readFileSync(path)).digest("hex").slice(0, 16);
    if (artifact.fonts?.[family] !== digest) failures.push("text metrics are stale for " + family + " (" + file + " changed); run npm run metrics:build");
    for (const weight of ["400", "700"]) {
      const table = artifact.families?.[family]?.[weight];
      if (!table || Object.keys(table.advances ?? {}).length < 300) failures.push("text metrics are incomplete for " + family + " " + weight);
    }
  }
  if (!artifact.unitsPerEm || !artifact.measuredWith) failures.push("text metrics do not record their units or measurement method");
}
if (failures.length) {
  console.error("TKA text-metric checks FAILED:");
  for (const failure of failures) console.error("- " + failure);
  process.exitCode = 1;
} else {
  console.log("TKA text metrics match the shipped fonts.");
}
