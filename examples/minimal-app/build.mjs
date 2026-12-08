#!/usr/bin/env node
// Builds the example the way a product would: run Panda over the composed config, then
// inline the generated token and recipe CSS into one page. No palette lives here.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "../..");
const distDir = resolve(here, "dist");
const stylesDir = resolve(here, "styled-system/styles");
const panda = resolve(repoRoot, "node_modules/.bin/panda");
if (!existsSync(panda)) throw new Error("panda is not installed; run npm install in the repository root");

const build = spawnSync(panda, ["cssgen", "-c", "panda.config.ts", "--splitting"], { cwd: here, encoding: "utf8" });
if (build.status !== 0) throw new Error("panda cssgen failed for the example:\n" + build.stdout + build.stderr);
for (const file of ["tokens.css", "recipes.css"]) {
  if (!existsSync(resolve(stylesDir, file))) throw new Error("panda cssgen did not emit styled-system/styles/" + file);
}

// `--splitting` writes one file per recipe and a recipes.css that only @imports them; a single
// inlined page has to expand those imports itself.
function inlineCss(file) {
  return readFileSync(file, "utf8").replace(/@import\s+['"]([^'"]+)['"];?/g, (match, target) => {
    const resolved = resolve(dirname(file), target);
    return existsSync(resolved) ? inlineCss(resolved) : match;
  });
}

const fontsHref = relative(distDir, resolve(repoRoot, "fonts/fonts.css")).split(sep).join("/");
const page = readFileSync(resolve(here, "src/index.html"), "utf8")
  .replace("<!--__FONTS_LINK__-->", '<link rel="stylesheet" href="' + fontsHref + '">')
  .replace("/*__TOKENS_CSS__*/", ["reset.css", "tokens.css", "global.css"].filter((name) => existsSync(resolve(stylesDir, name))).map((name) => readFileSync(resolve(stylesDir, name), "utf8")).join("\n"))
  .replace("/*__RECIPES_CSS__*/", inlineCss(resolve(stylesDir, "recipes.css")));
if (page.includes("__TOKENS_CSS__") || page.includes("__RECIPES_CSS__")) throw new Error("the example page kept a build placeholder");

mkdirSync(distDir, { recursive: true });
const outFile = resolve(distDir, "index.html");
writeFileSync(outFile, page);
console.log(JSON.stringify({ status: "BUILT", output: outFile, bytes: Buffer.byteLength(page), fonts: fontsHref }, null, 2));
