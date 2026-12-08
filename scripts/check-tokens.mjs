// Fails when the committed token artifact no longer matches panda.config.ts.
// This is the gate that keeps "generated" honest: the showcase, the document renderers and
// the MCP server all read tokens.json, so a stale artifact would ship stale values.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { buildTokens } from "./build-tokens.mjs";
import { ROOT } from "../documents/src/tokens.mjs";

const failures = [];
const { artifact, tokenCss } = await buildTokens();

for (const [file, expected] of [
  ["tokens.json", JSON.stringify(artifact, null, 2) + "\n"],
  ["tokens.css", tokenCss],
]) {
  let actual = "";
  try {
    actual = readFileSync(resolve(ROOT, file), "utf8");
  } catch {
    failures.push(file + " is missing. Run `npm run tokens:build` and commit it.");
    continue;
  }
  if (actual !== expected) failures.push(file + " is stale. Run `npm run tokens:build` and commit the result.");
}

if (failures.length) {
  console.error("TKA token artifact check FAILED:");
  for (const failure of failures) console.error("- " + failure);
  process.exit(1);
}
console.log(
  "TKA token artifact matches panda.config.ts (tokens.json: " +
    Object.keys(artifact.colors).length +
    " palette tokens, " +
    Object.keys(artifact.semantic).length +
    " semantic roles; tokens.css: " +
    Buffer.byteLength(tokenCss) +
    " bytes).",
);
