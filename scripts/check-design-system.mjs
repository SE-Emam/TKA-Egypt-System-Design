import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { SCAN_ROOTS, scanRepository } from "./lib/banned-patterns.mjs";

const root = process.cwd();
const configPath = join(root, "panda.config.ts");
const config = readFileSync(configPath, "utf8");
const requiredFiles = [
  "AGENTS.md",
  "docs/brand-and-visual-language.md",
  "docs/anti-ai-slop.md",
  "docs/architecture.md",
  "docs/accessibility-and-quality-gates.md",
  "tests/design-system.test.mjs",
];

const failures = [];
for (const path of requiredFiles) {
  if (!existsSync(join(root, path))) failures.push(`Missing required design-system file: ${path}`);
}

for (const [label, value] of [
  ["TKA royal blue", "#0846ED"],
  ["TKA yellow", "#FEB700"],
]) {
  if (!config.includes(value)) failures.push(`Missing exact brand anchor for ${label}: ${value}`);
}

if (!config.includes('outdir: "styled-system"')) failures.push("Panda generated output directory is not explicitly configured.");
if (!config.includes('actionPrimary: { value: "{colors.brand.500}" }')) failures.push("Primary actions must reference the canonical brand-blue token.");
if (!config.includes('onAccent: { value: "{colors.neutral.900}" }')) failures.push("Yellow accent must use a dark foreground token.");
if (!config.includes('minH: "44px"')) failures.push("Accessible 44px default target is missing from the shared recipes.");
if (!config.includes("_focusVisible")) failures.push("Visible keyboard focus recipe is missing.");
if (!config.includes("_motionReduce")) failures.push("Reduced-motion handling is missing.");

const scan = scanRepository(root);
failures.push(...scan.failures);
console.log(`Anti-slop scanner checked ${scan.scanned} files in: ${SCAN_ROOTS.join(", ")}`);

if (failures.length) {
  console.error("TKA design-system checks FAILED:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log("TKA design-system static checks passed.");
}
