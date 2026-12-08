// Proves the strict-token rule with the compiler, not with a review comment (DS-2).
//
// Writes two fixtures inside .test-artifacts/ (git-ignored, outside the repo's tsconfig
// include) and type-checks each in its own project: the off-scale one must fail, the
// on-scale one must pass. If someone widens a scale by "just adding a step", or turns
// strictTokens off, this gate fails.
import { mkdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { ROOT } from "../documents/src/tokens.mjs";

const dir = resolve(ROOT, ".test-artifacts/strictness");
mkdirSync(dir, { recursive: true });

const offScale = `import { css } from "../../styled-system/css";
export const a = css({ padding: "13px" });
export const b = css({ marginBlock: "2.5rem" });
export const c = css({ gap: "1.75rem" });
`;
const onScale = `import { css } from "../../styled-system/css";
export const a = css({ padding: "4" });
export const b = css({ color: "actionPrimary" });
export const c = css({ boxShadow: "raised" });
`;
writeFileSync(resolve(dir, "off-scale.ts"), offScale);
writeFileSync(resolve(dir, "on-scale.ts"), onScale);

const compilerOptions = {
  target: "ES2022",
  module: "NodeNext",
  moduleResolution: "NodeNext",
  strict: true,
  noEmit: true,
  skipLibCheck: true,
};
writeFileSync(resolve(dir, "tsconfig.off.json"), JSON.stringify({ compilerOptions, include: ["./off-scale.ts"] }, null, 2));
writeFileSync(resolve(dir, "tsconfig.on.json"), JSON.stringify({ compilerOptions, include: ["./on-scale.ts"] }, null, 2));

const tsc = resolve(ROOT, "node_modules/.bin/tsc");
const failures = [];

const on = spawnSync(tsc, ["-p", resolve(dir, "tsconfig.on.json")], { cwd: ROOT, encoding: "utf8" });
if (on.status !== 0) failures.push("on-scale values must compile, but tsc failed:\n" + (on.stdout || "") + (on.stderr || ""));

const off = spawnSync(tsc, ["-p", resolve(dir, "tsconfig.off.json")], { cwd: ROOT, encoding: "utf8" });
const offOutput = (off.stdout || "") + (off.stderr || "");
if (off.status === 0) failures.push("off-scale values compiled. The scales are not enforced: strictTokens is off or a scale was widened.");
for (const literal of ['"13px"', '"2.5rem"', '"1.75rem"']) {
  if (!offOutput.includes(literal)) failures.push("tsc did not reject " + literal + "; the scale no longer owns that property");
}

if (failures.length) {
  console.error("TKA token-strictness gate FAILED:");
  for (const failure of failures) console.error("- " + failure);
  process.exit(1);
}
console.log("TKA token-strictness gate passed: off-scale spacing values fail to compile, on-scale values pass.");
