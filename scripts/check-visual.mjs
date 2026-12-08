// Visual regression gate (DS-4).
//
// Screenshots the built showcase at 390px and 1440px in both directions plus one focus
// state, and compares them with the committed baselines. The baselines are evidence that
// the page was looked at; they are not a substitute for looking at it again after a change.
//   node scripts/check-visual.mjs            compare
//   node scripts/check-visual.mjs --update   rewrite the baselines
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "playwright";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";
import { ROOT } from "../documents/src/tokens.mjs";

const BASELINE_DIR = resolve(ROOT, "tests/visual/baselines");
const CURRENT_DIR = resolve(ROOT, ".test-artifacts/visual");
const update = process.argv.includes("--update");
// Portability budget, not a quality budget: the same layout renders with different font
// anti-aliasing on different machines and font stacks, which shows up as sub-pixel noise. A real
// layout change moves far more than 1% of the pixels, so 1% keeps the gate meaningful while
// letting it pass on a machine other than the one that recorded the baseline.
const MAX_DIFF_RATIO = 0.01;

if (!existsSync(resolve(ROOT, "site/index.html"))) {
  console.error("site/index.html is missing; run npm run showcase:build first");
  process.exit(1);
}

const shots = [
  { name: "showcase-390-ltr", width: 390, dir: "ltr", theme: "light", full: true },
  { name: "showcase-1440-ltr", width: 1440, dir: "ltr", theme: "light", full: true },
  { name: "showcase-390-rtl", width: 390, dir: "rtl", theme: "light", full: true },
  { name: "showcase-1440-rtl", width: 1440, dir: "rtl", theme: "light", full: true },
  { name: "showcase-1440-dark", width: 1440, dir: "ltr", theme: "dark", full: true },
  { name: "focus-state-1440", width: 1440, dir: "ltr", theme: "light", full: false },
];

mkdirSync(CURRENT_DIR, { recursive: true });
mkdirSync(BASELINE_DIR, { recursive: true });

const browser = await chromium.launch();
const results = [];
try {
  for (const shot of shots) {
    const context = await browser.newContext({ viewport: { width: shot.width, height: shot.full ? 900 : 700 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    await page.goto("file://" + resolve(ROOT, "site/index.html"));
    await page.evaluate(({ dir, theme }) => {
      document.documentElement.dir = dir;
      document.documentElement.lang = dir === "rtl" ? "ar" : "en";
      document.documentElement.dataset.theme = theme;
      document.querySelectorAll("[data-en][data-ar]").forEach((node) => { node.textContent = node.dataset[dir === "rtl" ? "ar" : "en"]; });
    }, shot);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(150);
    const target = resolve(CURRENT_DIR, shot.name + ".png");
    if (shot.full) {
      await page.screenshot({ path: target, fullPage: true });
    } else {
      await page.locator("#component-button .example").scrollIntoViewIfNeeded();
      await page.locator("#component-button .tka-button--variant_primary").first().focus();
      await page.locator("#component-button").screenshot({ path: target });
    }
    results.push({ shot, target });
    await context.close();
  }
} finally {
  await browser.close();
}

const failures = [];
for (const { shot, target } of results) {
  const baseline = resolve(BASELINE_DIR, shot.name + ".png");
  if (update) {
    writeFileSync(baseline, readFileSync(target));
    console.log("UPDATED " + shot.name + ".png");
    continue;
  }
  if (!existsSync(baseline)) {
    failures.push(shot.name + ": no baseline. Run `npm run visual:update` and commit tests/visual/baselines/.");
    continue;
  }
  const a = PNG.sync.read(readFileSync(baseline));
  const b = PNG.sync.read(readFileSync(target));
  if (a.width !== b.width || a.height !== b.height) {
    failures.push(shot.name + ": size changed from " + a.width + "x" + a.height + " to " + b.width + "x" + b.height);
    continue;
  }
  const diff = new PNG({ width: a.width, height: a.height });
  const changed = pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: 0.1 });
  const ratio = changed / (a.width * a.height);
  if (ratio > MAX_DIFF_RATIO) {
    const diffPath = resolve(CURRENT_DIR, shot.name + ".diff.png");
    writeFileSync(diffPath, PNG.sync.write(diff));
    failures.push(shot.name + ": " + (ratio * 100).toFixed(2) + "% of pixels changed, see " + diffPath);
  } else {
    console.log("PASS " + shot.name + " (" + (ratio * 100).toFixed(3) + "% changed)");
  }
}

if (failures.length) {
  console.error("\nTKA visual gate FAILED:");
  for (const failure of failures) console.error("- " + failure);
  process.exit(1);
}
console.log("\nTKA visual gate passed (" + results.length + " snapshots).");
