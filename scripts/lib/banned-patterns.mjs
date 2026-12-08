// Anti-AI-slop static scanner. Shared by `npm run check` (scripts/check-design-system.mjs)
// and tests/anti-slop-gate.test.mjs. This file declares the patterns, so it is not scanned.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";

// Directories that hold real code in this repository (there is no src/).
export const SCAN_ROOTS = ["src", "showcase", "documents/src", "documents/office", "documents/profiles", "documents/schemas", "examples", "skills", "mcp", "scripts", "tests"];
export const EXTENSIONS = [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".css", ".html", ".json"];
export const SKIP_DIRS = new Set(["node_modules", "styled-system", "site", "dist", ".test-artifacts"]);
// Files that declare the patterns themselves.
export const SKIP_FILES = new Set(["scripts/lib/banned-patterns.mjs"]);
// The only raw hex literals allowed in code: the two documented brand anchors.
export const ALLOWED_HEX = new Set(["#0846ed", "#feb700"]);
// Per-file exceptions, each with a reason. Keep this list short.
export const HEX_ALLOWED_FILES = {
  "tests/document-system.test.mjs": "fixtures that prove unapproved and canonical colors are rejected or extracted",
};
export const MIN_FILES_SCANNED = 10;

export const BANNED = [
  ["gradient", /(?:linear|radial|conic)-gradient\s*\(/i],
  ["glass/blur effect", /backdrop-filter\s*:|filter\s*:\s*blur\s*\(/i],
  ["text gradient", /background-clip\s*:\s*text|-webkit-background-clip\s*:\s*text/i],
  ["raw hex color", /#[\da-f]{8}\b|#[\da-f]{6}\b|#[\da-f]{3,4}\b/gi],
  ["fake placeholder copy", /lorem ipsum|your company here|insert testimonial/i],
  // The AI card tell: a decorative stripe down one side of a card, panel or alert.
  // State indicators on a control's trailing edge are not this pattern.
  ["side accent border on a card", /border-inline-start(?:-width|-style|-color)?\s*:|borderInlineStart(?:Width|Style|Color)?\s*:|border-left\s*:/i],
];

function walk(root, dir, found) {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(root, path, found);
    } else if (EXTENSIONS.some((ext) => entry.name.endsWith(ext))) {
      const rel = relative(root, path).split(sep).join("/");
      if (!SKIP_FILES.has(rel)) found.push(rel);
    }
  }
}

/** Returns { scanned, failures } for the given repo root. */
export function scanRepository(root, scanRoots = SCAN_ROOTS) {
  const failures = [];
  const files = [];
  for (const rel of scanRoots) {
    if (!existsSync(join(root, rel))) failures.push(`Scan root does not exist: ${rel} (the gate must scan real code)`);
    walk(root, join(root, rel), files);
  }
  if (files.length < MIN_FILES_SCANNED) failures.push(`Anti-slop scanner found only ${files.length} files; expected at least ${MIN_FILES_SCANNED}. It is not scanning real code.`);
  for (const rel of files) {
    const source = readFileSync(join(root, rel), "utf8");
    for (const [label, pattern] of BANNED) {
      pattern.lastIndex = 0;
      if (label === "raw hex color") {
        if (rel in HEX_ALLOWED_FILES) continue;
        const bad = (source.match(pattern) || []).filter((hex) => !ALLOWED_HEX.has(hex.toLowerCase()));
        if (bad.length) failures.push(`${label} violation in ${rel}: ${[...new Set(bad)].slice(0, 3).join(", ")}`);
      } else if (pattern.test(source)) {
        failures.push(`${label} violation in ${rel}`);
      }
    }
  }
  return { scanned: files.length, failures };
}
