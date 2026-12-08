import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SCAN_ROOTS, scanRepository } from "../scripts/lib/banned-patterns.mjs";

const repo = new URL("..", import.meta.url).pathname;

test("the scanner covers real directories that exist in this repository", () => {
  const result = scanRepository(repo);
  assert.ok(result.scanned >= 10, `scanned ${result.scanned} files`);
  assert.deepEqual(result.failures, []);
  // The component recipes live in src/recipes, so the scanner has to cover src/ as well.
  assert.ok(SCAN_ROOTS.includes("src"), "the scanner must cover src/, where the recipes live");
});

function fixtureRepo(file, content) {
  const dir = mkdtempSync(join(tmpdir(), "tka-slop-"));
  for (let i = 0; i < 12; i += 1) {
    mkdirSync(join(dir, "scripts"), { recursive: true });
    writeFileSync(join(dir, "scripts", `ok-${i}.mjs`), "export const ok = true;\n");
  }
  for (const root of SCAN_ROOTS) mkdirSync(join(dir, root), { recursive: true });
  mkdirSync(join(dir, "showcase"), { recursive: true });
  writeFileSync(join(dir, file), content);
  return dir;
}

// Banned strings are assembled at run time so this file never contains them.
const cases = [
  ["gradient", "showcase/page.css", "a{background:" + "linear-" + "gradient(red,blue)}"],
  ["blur", "showcase/page.css", "a{backdrop-" + "filter:" + "blur" + "(4px)}"],
  ["raw hex", "showcase/page.html", "<p style=\"color:" + "#" + "ff00ff\">x</p>"],
  ["placeholder copy", "mcp/copy.mjs", "export const t = \"" + "Lorem " + "ipsum\";"],
  ["card side accent bar", "showcase/card.css", ".card{" + "border-" + "inline-start" + ":3px solid red}"],
];
for (const [label, file, content] of cases) {
  test(`gate fails on a banned ${label} in real code`, () => {
    const dir = fixtureRepo(file, content);
    try {
      const { failures } = scanRepository(dir);
      assert.ok(failures.some((f) => f.includes(file)), `expected a failure for ${file}, got ${JSON.stringify(failures)}`);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
}

test("brand anchors are the only raw hex allowed", () => {
  const dir = fixtureRepo("showcase/ok.css", "a{color:#0846ED;border-color:#feb700}");
  try {
    assert.deepEqual(scanRepository(dir).failures, []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("gate fails when it has nothing real to scan", () => {
  const dir = mkdtempSync(join(tmpdir(), "tka-empty-"));
  try {
    assert.ok(scanRepository(dir).failures.length > 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
