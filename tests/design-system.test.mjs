import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { contrast, paletteColor, semanticColor } from "./helpers/tokens.mjs";

const config = readFileSync(new URL("../panda.config.ts", import.meta.url), "utf8");
// The recipes moved to src/recipes (one module per component); these checks follow them there.
const recipeSource = (name) => readFileSync(new URL("../src/recipes/" + name + ".ts", import.meta.url), "utf8");
const allRecipes = readdirSync(new URL("../src/recipes/", import.meta.url))
  .filter((name) => name.endsWith(".ts") && name !== "index.ts")
  .map((name) => recipeSource(name.replace(/\.ts$/, "")))
  .join("\n");
const brandDocs = readFileSync(new URL("../docs/brand-and-visual-language.md", import.meta.url), "utf8");
const antiSlop = readFileSync(new URL("../docs/anti-ai-slop.md", import.meta.url), "utf8");
const architecture = readFileSync(new URL("../docs/architecture.md", import.meta.url), "utf8");

test("brand anchors are exact and documented", () => {
  assert.match(config, /500:\s*\{ value: "#0846ED"/);
  assert.match(config, /500:\s*\{ value: "#FEB700"/);
  assert.match(brandDocs, /#0846ED/);
  assert.match(brandDocs, /#FEB700/);
});

test("approved primary-action foreground meets WCAG AA normal-text contrast", () => {
  assert.ok(contrast("#0846ED", paletteColor("neutral", 0)) >= 4.5, "white on TKA blue must be at least 4.5:1");
});

test("approved yellow foreground is dark and meets WCAG AA", () => {
  assert.ok(contrast("#FEB700", paletteColor("neutral", 900)) >= 4.5, "dark neutral on TKA yellow must be at least 4.5:1");
  assert.ok(contrast("#FEB700", paletteColor("neutral", 0)) < 4.5, "white text must not be approved on TKA yellow");
});

test("semantic roles reference canonical palette tokens", () => {
  assert.match(config, /actionPrimary:\s*\{ value: "\{colors\.brand\.500\}" \}/);
  assert.match(config, /onAccent:\s*\{ value: "\{colors\.neutral\.900\}" \}/);
});

test("shared interaction recipes provide focus, disabled, touch-target and reduced-motion states", () => {
  assert.match(allRecipes, /minH: "control"/);
  assert.match(config, /control: \{ value: "44px"/);
  assert.match(allRecipes, /_focusVisible/);
  assert.match(allRecipes, /_disabled/);
  assert.match(allRecipes, /_motionReduce/);
});

test("anti-slop standard explicitly rejects generic decorative patterns", () => {
  for (const phrase of ["glassmorphism", "decorative blobs", "fake KPI numbers", "emoji", "raw color literals"]) {
    assert.ok(antiSlop.toLowerCase().includes(phrase.toLowerCase()), `anti-slop standard must mention: ${phrase}`);
  }
});

test("architecture documents one executable token source of truth", () => {
  assert.match(architecture, /panda\.config\.ts.*owns executable tokens/s);
  assert.match(architecture, /Do not maintain a parallel hand-written palette/);
});

test("dark-mode focus ring retains accessible contrast and tokens are wired", () => {
  assert.ok(contrast(semanticColor("focusRing", "dark"), semanticColor("canvas", "dark")) >= 3, "dark focus ring on the dark canvas must reach 3:1");
  assert.ok(contrast(semanticColor("focusRing", "light"), semanticColor("canvas", "light")) >= 3, "light focus ring on the canvas must reach 3:1");
  assert.match(config, /focusRing:\s*\{ value: \{ base: "\{colors\.brand\.500\}", _dark: "\{colors\.brand\.300\}" \} \}/);
});

test("README carries no dead showcase link and no open-pull-request status wording", () => {
  const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
  assert.doesNotMatch(readme, /github\.io/);
  assert.doesNotMatch(readme, /GitHub Pages workflow/);
  assert.doesNotMatch(readme, /This pull request/);
  assert.doesNotMatch(readme, /empty at the start of the bootstrap/);
  assert.match(readme, /ships no logo/);
});

test("no document claims the repository contains logo files", () => {
  const files = ["README.md", "AGENTS.md", "docs/agent-skill.md", "docs/mcp-server.md", "skills/tka-design-system/SKILL.md", "skills/tka-design-system/README.md", "mcp/tka-design-system-server.mjs"];
  for (const file of files) {
    const text = readFileSync(new URL("../" + file, import.meta.url), "utf8");
    assert.doesNotMatch(text, /repository (?:has|contains) (?:a )?blue/i, file);
    assert.doesNotMatch(text, /blue or white (?:TKA )?logo/i, file);
    assert.doesNotMatch(text, /actual logo files/i, file);
  }
  for (const file of ["docs/agent-skill.md", "skills/tka-design-system/SKILL.md", "mcp/tka-design-system-server.mjs"]) {
    const text = readFileSync(new URL("../" + file, import.meta.url), "utf8");
    assert.match(text, /ships no logo/i, file + " must state that the repository ships no logo");
    assert.match(text, /brand owner/i, file + " must say the logo comes from the brand owner");
  }
});

import { modes, darkCondition } from "./helpers/tokens.mjs";

const statusPairs = [["success", "successSurface"], ["warning", "warningSurface"], ["danger", "dangerSurface"], ["info", "infoSurface"]];

for (const mode of modes) {
  for (const [text, surface] of statusPairs) {
    test(`status pair ${text} on ${surface} reaches 4.5:1 in ${mode} mode, computed from tokens`, () => {
      const ratio = contrast(semanticColor(text, mode), semanticColor(surface, mode));
      assert.ok(ratio >= 4.5, `${text}/${surface} ${mode} is ${ratio.toFixed(2)}:1`);
    });
    test(`status text ${text} reaches 4.5:1 on canvas and surface in ${mode} mode`, () => {
      for (const base of ["canvas", "surface"]) {
        const ratio = contrast(semanticColor(text, mode), semanticColor(base, mode));
        assert.ok(ratio >= 4.5, `${text} on ${base} ${mode} is ${ratio.toFixed(2)}:1`);
      }
    });
  }
  test(`destructive button fill ${mode}: onDanger on dangerSolid reaches 4.5:1`, () => {
    assert.ok(contrast(semanticColor("onDanger", mode), semanticColor("dangerSolid", mode)) >= 4.5);
  });
}

test("every status role defines an explicit dark value", () => {
  for (const name of ["success", "warning", "danger", "info", "successSurface", "warningSurface", "dangerSurface", "infoSurface"]) {
    assert.notEqual(semanticColor(name, "dark"), semanticColor(name, "light"), `${name} must differ in dark mode`);
  }
});

test("dark mode has one switch: Panda's dark condition is the only theme mechanism", () => {
  assert.match(darkCondition, /^\[data-theme=["']?dark["']?\] &$/);
  const showcase = readFileSync(new URL("../showcase/index.template.html", import.meta.url), "utf8");
  // The page keeps no palette of its own: it consumes token variables and lets the
  // generated token layer own both modes.
  assert.doesNotMatch(showcase, /:root\{/);
  assert.match(showcase, /var\(--colors-/);
  assert.match(showcase, /dataset\.theme/);
  assert.doesNotMatch(showcase, /classList\.(?:add|toggle|remove)\(["']dark["']\)/);
  const tokensCss = readFileSync(new URL("../tokens.css", import.meta.url), "utf8");
  assert.match(tokensCss, /\[data-theme="dark"\] \{/);
  assert.match(tokensCss, /--colors-canvas: var\(--colors-neutral-950\)/);
});

test("showcase dark status colors are the dark token values, not private hexes", async () => {
  const { extractDesignTokens } = await import("../documents/src/renderers.mjs");
  const colors = extractDesignTokens().colors;
  assert.equal(colors.green200, semanticColor("success", "dark"));
  assert.equal(colors.amber200, semanticColor("warning", "dark"));
  assert.equal(colors.red200, semanticColor("danger", "dark"));
});

// ---- Token-level contrast gate for every semantic pair the system ships ----
const textPairs = [
  ["foreground", "canvas"], ["foreground", "surface"], ["foreground", "surfaceSubtle"],
  ["foregroundMuted", "canvas"], ["foregroundMuted", "surface"], ["foregroundMuted", "surfaceSubtle"],
  ["link", "canvas"], ["link", "surface"],
  ["onActionPrimary", "actionPrimary"], ["onActionPrimary", "actionPrimaryHover"], ["onActionPrimary", "actionPrimaryActive"],
  ["onAccent", "accent"], ["onHighlight", "highlight"], ["onDanger", "dangerSolid"],
  ["success", "successSurface"], ["warning", "warningSurface"], ["danger", "dangerSurface"], ["info", "infoSurface"],
];
for (const mode of modes) {
  for (const [fg, bg] of textPairs) {
    test(`text pair ${fg} on ${bg} reaches 4.5:1 in ${mode} mode`, () => {
      const ratio = contrast(semanticColor(fg, mode), semanticColor(bg, mode));
      assert.ok(ratio >= 4.5, `${fg}/${bg} ${mode} is ${ratio.toFixed(2)}:1`);
    });
  }
}

// Boundary/indicator colors that identify a control (WCAG 1.4.11 non-text contrast, 3:1).
const boundaryPairs = [
  ["borderStrong", "canvas", "field and secondary-button border on page"],
  ["borderStrong", "surface", "field and secondary-button border on surface"],
  ["borderStrong", "surfaceSubtle", "secondary-button border on its hover fill"],
  ["actionPrimaryBorder", "canvas", "primary-button boundary on page"],
  ["actionPrimaryBorder", "surface", "primary-button boundary on surface"],
  ["danger", "surface", "invalid-field border and danger-button border on surface"],
  ["danger", "canvas", "invalid-field border on page"],
  ["focusRing", "canvas", "focus ring on page"],
  ["focusRing", "surface", "focus ring on surface"],
];
for (const mode of modes) {
  for (const [fg, bg, label] of boundaryPairs) {
    test(`non-text pair ${fg} against ${bg} reaches 3:1 in ${mode} mode (${label})`, () => {
      const ratio = contrast(semanticColor(fg, mode), semanticColor(bg, mode));
      assert.ok(ratio >= 3, `${fg}/${bg} ${mode} is ${ratio.toFixed(2)}:1`);
    });
  }
}

test("recipes use the 3:1 boundary tokens", () => {
  const button = recipeSource("button");
  const field = recipeSource("field");
  assert.match(field, /borderColor: "borderStrong"/);
  assert.match(button, /borderColor: "borderStrong"/, "the secondary variant uses the strong border");
  assert.match(button, /borderColor: "actionPrimaryBorder"/, "the primary variant uses the primary boundary token");
  assert.match(config, /"a": \{\s*color: "link"/);
});

test("component recipes live in src/recipes and the config only imports them", () => {
  const recipeDir = new URL("../src/recipes/", import.meta.url);
  const files = readdirSync(recipeDir).filter((name) => name.endsWith(".ts") && name !== "index.ts");
  assert.ok(files.length >= 13, "expected one module per recipe, found " + files.length);
  const index = readFileSync(new URL("index.ts", recipeDir), "utf8");
  for (const file of files) {
    const name = file.replace(/\.ts$/, "");
    assert.match(index, new RegExp('from "./' + name + '\\.ts"'), "src/recipes/index.ts does not re-export " + file);
  }
  // The registry is the single source: every recipe module carries a className, and the config does
  // not define one inline any more.
  for (const file of files) {
    const body = readFileSync(new URL(file, recipeDir), "utf8");
    assert.match(body, /className: "tka-/, file + " does not define a tka-* recipe");
  }
  assert.match(config, /import \{ recipes \} from "\.\/src\/recipes\/index\.ts";/, "panda.config.ts must import the recipe registry");
  assert.doesNotMatch(config, /className: "tka-/, "a recipe is still defined inline in panda.config.ts");
  assert.match(config, /^\s+recipes,$/m, "panda.config.ts must register the imported recipe map");
});
