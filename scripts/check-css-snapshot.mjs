// Generates real CSS with `panda cssgen` and compares it with the committed snapshot.
// Usage: node scripts/check-css-snapshot.mjs [--update]
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const root = process.cwd();
const snapshot = join(root, "snapshots/design-system.css");
const panda = join(root, "node_modules/.bin/panda");
const work = mkdtempSync(join(tmpdir(), "tka-css-"));
const out = join(work, "styles.css");
const run = spawnSync(panda, ["cssgen", "--outfile", out], { cwd: root, encoding: "utf8" });
if (run.status !== 0 || !existsSync(out)) {
  console.error("panda cssgen failed:\n" + run.stdout + run.stderr);
  process.exit(1);
}
const css = readFileSync(out, "utf8");
rmSync(work, { recursive: true, force: true });

const failures = [];
for (const needle of [".tka-button", ".tka-field", '[data-theme="dark"]', "--colors-action-primary", "--colors-border-strong", "#0846ED", "#FEB700"]) {
  if (!css.includes(needle)) failures.push(`Generated CSS is missing ${needle}`);
}
if (css.length < 10000) failures.push(`Generated CSS is suspiciously small (${css.length} bytes)`);

if (process.argv.includes("--update")) {
  mkdirSync(dirname(snapshot), { recursive: true });
  writeFileSync(snapshot, css);
  console.log(`Updated ${snapshot} (${css.length} bytes)`);
} else if (!existsSync(snapshot)) {
  failures.push("snapshots/design-system.css is missing. Run `npm run css:update` and commit it.");
} else if (readFileSync(snapshot, "utf8") !== css) {
  failures.push("Generated CSS differs from snapshots/design-system.css. Review the change, then run `npm run css:update` and commit it with the reason.");
} else {
  console.log(`Panda CSS matches snapshots/design-system.css (${css.length} bytes).`);
}
if (failures.length) {
  console.error("TKA CSS snapshot check FAILED:");
  for (const f of failures) console.error(`- ${f}`);
  process.exit(1);
}
