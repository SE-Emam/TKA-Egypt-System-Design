import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const artifact = JSON.parse(readFileSync(join(ROOT, "tokens.json"), "utf8"));
const tokenCss = readFileSync(join(ROOT, "tokens.css"), "utf8");

test("the token artifact carries the anchors, both modes of every role, and the system scales", () => {
  assert.equal(artifact.source, "panda.config.ts");
  assert.equal(artifact.colors["brand.500"], "#0846ED");
  assert.equal(artifact.colors["accent.500"], "#FEB700");
  for (const [name, role] of Object.entries(artifact.semantic)) {
    assert.match(role.light, /^(#[0-9A-F]{6}|rgba?\()/i, name + " light value");
    assert.match(role.dark, /^(#[0-9A-F]{6}|rgba?\()/i, name + " dark value");
  }
  assert.deepEqual(Object.keys(artifact.spacing).sort(), ["0", "1", "2", "3", "4", "5", "6", "7", "8", "pageGutter", "sectionGap"]);
  assert.deepEqual(Object.keys(artifact.shadows).sort(), ["overlay", "raised"]);
  assert.deepEqual(Object.keys(artifact.durations).sort(), ["fast", "instant", "normal", "slow"]);
  assert.deepEqual(Object.keys(artifact.breakpoints).sort(), ["lg", "md", "sm", "xl"]);
  assert.ok(Object.keys(artifact.zIndex).length >= 5);
});

test("tokens.css is the file tokens.json points at, and it is the CSS Panda emits", () => {
  assert.equal(artifact.css.path, "tokens.css");
  assert.equal(createHash("sha256").update(tokenCss).digest("hex"), artifact.css.sha256);
  for (const variable of ["--colors-brand-500", "--colors-canvas", "--spacing-4", "--radii-control", "--shadows-raised", "--z-index-dialog"]) {
    assert.ok(tokenCss.includes(variable), "token CSS is missing " + variable);
  }
});

test("the MCP server serves the artifact instead of a hand-written copy of the values", async () => {
  const { spawnSync } = await import("node:child_process");
  const server = join(ROOT, "mcp/tka-design-system-server.mjs");
  const call = (name) =>
    spawnSync(process.execPath, [server], {
      cwd: ROOT,
      input: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: {} } }) + "\n",
      encoding: "utf8",
      timeout: 10000,
    });
  const tokens = JSON.parse(call("tka_get_tokens").stdout.trim().split("\n")[0]).result.structuredContent;
  assert.equal(tokens.colors["brand.500"], "#0846ED");
  assert.equal(tokens.spacing["4"], artifact.spacing["4"]);
  const rules = JSON.parse(call("tka_get_design_rules").stdout.trim().split("\n")[0]).result.structuredContent;
  assert.equal(rules.brand.primaryBlue, artifact.colors["brand.500"]);
  assert.match(rules.tokenArtifact, /tokens\.json/);
});

test("reformatting panda.config.ts does not change the showcase build or the HTML export", () => {
  const work = mkdtempSync(join(tmpdir(), "tka-reformat-"));
  try {
    for (const entry of ["documents", "scripts", "showcase", "fonts", "styled-system", "tokens.json", "tokens.css", "package.json", "panda.config.ts", "src", "tsconfig.json", "mcp"]) {
      cpSync(join(ROOT, entry), join(work, entry), { recursive: true });
    }
    symlinkSync(join(ROOT, "node_modules"), join(work, "node_modules"), "dir");

    // A hostile reformat: strip every line comment and all indentation, keeping the config valid.
    // The recipes live in src/recipes now, so they get the same treatment: a reformat there must not
    // move the token artifact, the recipe CSS or the HTML export either.
    const hostile = (text) => text
      .split("\n")
      .map((line) => line.replace(/\s*\/\/.*$/, "").trim())
      .filter((line) => line.length > 0)
      .join("\n");
    for (const relative of ["panda.config.ts", ...readdirSync(join(ROOT, "src/recipes")).filter((name) => name.endsWith(".ts")).map((name) => "src/recipes/" + name)]) {
      const original = readFileSync(join(ROOT, relative), "utf8");
      const reformatted = hostile(original);
      assert.notEqual(reformatted, original, relative + " should change under a hostile reformat");
      writeFileSync(join(work, relative), reformatted);
    }

    const build = execFileSync(process.execPath, ["scripts/build-showcase.mjs"], { cwd: work, encoding: "utf8", timeout: 60000 });
    assert.match(build, /"status": "BUILT"/);
    const html = readFileSync(join(work, "site/index.html"), "utf8");
    assert.ok(html.includes("--colors-brand-500"), "showcase lost the token layer after a config reformat");
    assert.ok(html.includes("tka-dialog__panel"), "showcase lost the recipe layer after a config reformat");

    const exportScript = [
      'import { renderHtml, extractDesignTokens } from "./documents/src/renderers.mjs";',
      'import { readFileSync } from "node:fs";',
      'const doc = JSON.parse(readFileSync("documents/examples/acceptance-sample.json", "utf8"));',
      'const html = renderHtml(doc, extractDesignTokens());',
      'if (!html.includes("#0846ED")) throw new Error("HTML export lost the brand anchor");',
      'if (!html.includes("data:font/woff2;base64,")) throw new Error("HTML export lost the embedded fonts");',
      'console.log("EXPORT_OK");',
    ].join("\n");
    const out = execFileSync(process.execPath, ["--input-type=module", "-e", exportScript], { cwd: work, encoding: "utf8", timeout: 60000 });
    assert.match(out, /EXPORT_OK/);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
});
