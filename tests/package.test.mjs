import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const root = new URL("..", import.meta.url).pathname;
const pkg = JSON.parse(readFileSync(root + "package.json", "utf8"));

test("package is installable: not private, licensed, with exports, files, types and a Panda peer dependency", () => {
  assert.equal(pkg.private, undefined);
  assert.equal(pkg.license, "Apache-2.0");
  assert.ok(existsSync(root + "LICENSE"));
  assert.match(readFileSync(root + "LICENSE", "utf8"), /Apache License\s+Version 2\.0/);
  assert.ok(pkg.exports && pkg.files && pkg.types);
  assert.ok(pkg.peerDependencies?.["@pandacss/dev"]);
  assert.ok(existsSync(root + pkg.types));
  for (const target of Object.values(pkg.exports)) {
    const files = typeof target === "string" ? [target] : Object.values(target);
    for (const file of files) assert.ok(existsSync(root + file), `exports target missing: ${file}`);
  }
  for (const entry of pkg.files) assert.ok(existsSync(root + entry), `files entry missing: ${entry}`);
});

test("one version everywhere: the MCP server reports the package.json version", () => {
  const init = { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "test", version: "1" } } };
  const run = spawnSync(process.execPath, [root + "mcp/tka-design-system-server.mjs"], { input: JSON.stringify(init) + "\n", encoding: "utf8", timeout: 10000 });
  const reply = JSON.parse(run.stdout.trim().split("\n")[0]);
  assert.equal(reply.result.serverInfo.version, pkg.version);
  for (const file of ["README.md", "docs/mcp-server.md", "AGENTS.md"]) {
    const text = readFileSync(root + file, "utf8");
    for (const found of text.match(/\b(?:v|version )\d+\.\d+\.\d+\b/g) || []) {
      assert.ok(found.endsWith(pkg.version), `${file} mentions ${found}, package.json is ${pkg.version}`);
    }
  }
});

test("npm pack includes the license, the config, and no logo or image files", () => {
  const run = spawnSync("npm", ["pack", "--dry-run", "--json"], { cwd: root, encoding: "utf8", timeout: 60000 });
  assert.equal(run.status, 0, run.stderr);
  const names = JSON.parse(run.stdout)[0].files.map((f) => f.path);
  for (const needed of ["LICENSE", "panda.config.ts", "package.json", "mcp/tka-design-system-server.mjs", "documents/src/renderers.mjs"]) {
    assert.ok(names.includes(needed), `${needed} missing from the package`);
  }
  assert.ok(!names.some((n) => /\.(png|jpe?g|webp|svg|avif)$/i.test(n)), "package must not contain image files");
});
