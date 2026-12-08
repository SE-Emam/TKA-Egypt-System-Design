// Keeps one canonical copy of each rule and proves the copies cannot drift apart (DS-7).
//
//  1. Each topic has exactly one canonical document, marked with `<!-- canonical: topic -->`.
//  2. The files that used to restate those rules link to the canonical document instead.
//  3. A rule phrase may appear only in its canonical document, never in a linking file.
//  4. Every relative Markdown link resolves to a file that exists.
//  5. Every dated decision a doc cites has a record in docs/decisions/.
//  6. CHANGELOG.md keeps an Unreleased section, so work is recorded with the change.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";

const root = process.cwd();
const failures = [];
const read = (path) => readFileSync(join(root, path), "utf8");

const CANONICAL = {
  brand: "docs/brand-and-visual-language.md",
  "accessibility-and-quality": "docs/accessibility-and-quality-gates.md",
  "anti-ai-slop": "docs/anti-ai-slop.md",
};
const LINKING_FILES = [
  "AGENTS.md",
  ".github/PULL_REQUEST_TEMPLATE.md",
  "docs/agent-skill.md",
  "skills/tka-design-system/SKILL.md",
  "docs/architecture.md",
  "CONTRIBUTING.md",
];

// Phrases that belong to one canonical document only. A linking file may name the document,
// never restate the rule.
const EXCLUSIVE_PHRASES = [
  "glassmorphism",
  "backdrop blur",
  "text gradient",
  "fake metrics",
  "three-" + "card",
  "lorem" + " ipsum",
  "border-inline-start",
  "border-left",
];

for (const [topic, file] of Object.entries(CANONICAL)) {
  if (!existsSync(join(root, file))) {
    failures.push(`Canonical document for ${topic} is missing: ${file}`);
    continue;
  }
  const text = read(file);
  const marker = "<!-- canonical: " + topic + " -->";
  if (!text.includes(marker)) failures.push(`${file} is the canonical ${topic} document but does not declare ${marker}`);
}
for (const file of readMarkdownFiles()) {
  const text = read(file);
  for (const marker of text.match(/<!-- canonical: [a-z-]+ -->/g) ?? []) {
    const topic = marker.replace("<!-- canonical: ", "").replace(" -->", "");
    if (CANONICAL[topic] && CANONICAL[topic] !== file) {
      failures.push(`${file} declares the ${topic} marker but ${CANONICAL[topic]} is canonical`);
    }
  }
}

function readMarkdownFiles() {
  const found = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (["node_modules", "styled-system", "site", ".test-artifacts", ".git"].includes(entry.name)) continue;
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.name.endsWith(".md")) found.push(relative(root, path).split(sep).join("/"));
    }
  };
  for (const dir of [".", "docs", "skills", "examples", ".github"]) {
    if (existsSync(join(root, dir))) walk(join(root, dir));
  }
  return [...new Set(found)];
}

// 2. The linking files must point at the canonical documents and must not restate them.
for (const file of LINKING_FILES) {
  if (!existsSync(join(root, file))) {
    failures.push(`Expected linking file is missing: ${file}`);
    continue;
  }
  const text = read(file);
  for (const [topic, canonical] of Object.entries(CANONICAL)) {
    const target = relative(dirname(file), canonical).split(sep).join("/");
    if (!text.includes(target)) failures.push(`${file} does not link the canonical ${topic} document (${target})`);
  }
  for (const phrase of EXCLUSIVE_PHRASES) {
    if (text.toLowerCase().includes(phrase)) {
      failures.push(`${file} restates the canonical rule phrase "${phrase}"; link to ${CANONICAL["anti-ai-slop"]} instead`);
    }
  }
}

// 4. Every relative link resolves.
for (const file of readMarkdownFiles()) {
  const text = read(file);
  for (const match of text.matchAll(/\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
    const target = match[1];
    if (/^(?:https?:|mailto:|tel:|#)/.test(target)) continue;
    const clean = target.split("#")[0];
    if (!clean) continue;
    const resolved = resolve(dirname(join(root, file)), clean);
    if (!existsSync(resolved)) failures.push(`${file} links to a missing file: ${target}`);
  }
}

// 5. Dated decisions have records.
const decisionsDir = join(root, "docs/decisions");
const records = existsSync(decisionsDir)
  ? readdirSync(decisionsDir).filter((name) => /^\d{4}-\d{2}-\d{2}-.+\.md$/.test(name)).map((name) => name.slice(0, 10))
  : [];
for (const file of readMarkdownFiles()) {
  const text = read(file);
  for (const match of text.matchAll(/decided\s+(\d{4}-\d{2}-\d{2})/gi)) {
    if (!records.includes(match[1])) failures.push(`${file} cites the decision of ${match[1]} but docs/decisions/ has no record for it`);
  }
}

// 6. Changelog discipline.
if (!existsSync(join(root, "CHANGELOG.md"))) failures.push("CHANGELOG.md is missing");
else if (!/^## \[Unreleased\]/m.test(read("CHANGELOG.md"))) failures.push("CHANGELOG.md has no [Unreleased] section");

if (failures.length) {
  console.error("TKA documentation consistency checks FAILED:");
  for (const failure of failures) console.error("- " + failure);
  process.exitCode = 1;
} else {
  console.log(`TKA documentation consistency checks passed (${readMarkdownFiles().length} Markdown files, ${records.length} decision records).`);
}
