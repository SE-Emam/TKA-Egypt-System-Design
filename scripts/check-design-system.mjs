import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { SCAN_ROOTS, scanRepository } from "./lib/banned-patterns.mjs";

const root = process.cwd();
const configPath = join(root, "panda.config.ts");
const config = readFileSync(configPath, "utf8");
// The component recipes live in src/recipes, one module per component. Recipe-level assertions read
// the whole registry so a new recipe cannot skip them.
const recipeDir = join(root, "src/recipes");
const recipeSource = readdirSync(recipeDir)
  .filter((name) => name.endsWith(".ts") && name !== "index.ts")
  .sort()
  .map((name) => readFileSync(join(recipeDir, name), "utf8"))
  .join(String.fromCharCode(10));
const requiredFiles = [
  "AGENTS.md",
  "docs/brand-and-visual-language.md",
  "docs/anti-ai-slop.md",
  "docs/architecture.md",
  "docs/accessibility-and-quality-gates.md",
  "tests/design-system.test.mjs",
  "docs/components.md",
  "tokens.json",
  "tokens.css",
  "fonts/fonts.css",
  "fonts/fonts.json",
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
if (!recipeSource.includes('minH: "control"')) failures.push("Recipes must use the 44px `control` size token as the default target.");
if (!/control: \{ value: "44px"/.test(config)) failures.push("sizes.control must be 44px (WCAG 2.5.8 target).");
if (!config.includes("strictTokens: true")) failures.push("strictTokens must be on: off-scale values have to fail to compile.");
if (!recipeSource.includes("_focusVisible")) failures.push("Visible keyboard focus recipe is missing.");
if (!recipeSource.includes("_motionReduce")) failures.push("Reduced-motion handling is missing.");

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
